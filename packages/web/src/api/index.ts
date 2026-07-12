import { Hono } from 'hono';
import { cors } from "hono/cors"
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { eq } from "drizzle-orm";
import { PDFParse } from "pdf-parse";
import { s3 } from "./lib/s3";
import { db } from "./database";
import * as schema from "./database/schema";
import { parseExamFromText } from "./agent/parse-exam";

const app = new Hono()
  .basePath('api')
  .use(cors({ origin: (origin) => origin ?? "*", credentials: true, exposeHeaders: ["set-auth-token"] }))
  .get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }, 200))
  .get('/health', (c) => c.json({ status: 'ok' }, 200))

  // ---- Upload ----
  .post("/upload/presign", async (c) => {
    const { filename, contentType } = await c.req.json();
    const key = `uploads/${Date.now()}-${filename}`;
    const url = await getSignedUrl(
      s3,
      new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, ContentType: contentType }),
      { expiresIn: 600 },
    );
    return c.json({ url, key }, 200);
  })

  // ---- Parse a PDF (already uploaded to tigris) into structured questions ----
  .post("/exams/parse", async (c) => {
    const { key } = await c.req.json();
    const getUrl = await getSignedUrl(
      s3,
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }),
      { expiresIn: 300 },
    );
    const res = await fetch(getUrl);
    const buffer = Buffer.from(await res.arrayBuffer());

    const parser = new PDFParse({ data: buffer });
    const textResult = await parser.getText();
    const pdfText = textResult.text;

    if (!pdfText || pdfText.trim().length < 20) {
      return c.json({ error: "Could not extract text from this PDF. Try another file." }, 400);
    }

    const parsed = await parseExamFromText(pdfText);
    return c.json(parsed, 200);
  })

  // ---- Exams ----
  .get("/exams", async (c) => {
    const rows = await db.select().from(schema.exams).orderBy(schema.exams.createdAt);
    const withCounts = await Promise.all(
      rows.map(async (exam) => {
        const qs = await db.select().from(schema.questions).where(eq(schema.questions.examId, exam.id));
        return { ...exam, questionCount: qs.length };
      }),
    );
    return c.json({ exams: withCounts.reverse() }, 200);
  })

  .post("/exams", async (c) => {
    const body = await c.req.json<{
      title: string;
      durationMinutes: number;
      questions: Array<{
        questionText: string;
        optionA: string;
        optionB: string;
        optionC: string;
        optionD: string;
        correctOption: string;
      }>;
    }>();

    const [exam] = await db
      .insert(schema.exams)
      .values({ title: body.title, durationMinutes: body.durationMinutes ?? 20 })
      .returning();

    if (body.questions?.length) {
      await db.insert(schema.questions).values(
        body.questions.map((q, i) => ({
          examId: exam!.id,
          questionText: q.questionText,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          correctOption: q.correctOption,
          orderIndex: i,
        })),
      );
    }

    return c.json({ exam }, 201);
  })

  .get("/exams/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const [exam] = await db.select().from(schema.exams).where(eq(schema.exams.id, id));
    if (!exam) return c.json({ error: "Not found" }, 404);
    const qs = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.examId, id))
      .orderBy(schema.questions.orderIndex);
    return c.json({ exam, questions: qs }, 200);
  })

  .delete("/exams/:id", async (c) => {
    const id = Number(c.req.param("id"));
    await db.delete(schema.exams).where(eq(schema.exams.id, id));
    return c.json({ ok: true }, 200);
  })

  // Questions for taking the exam WITHOUT correct answers leaking to client, randomized
  .get("/exams/:id/take", async (c) => {
    const id = Number(c.req.param("id"));
    const [exam] = await db.select().from(schema.exams).where(eq(schema.exams.id, id));
    if (!exam) return c.json({ error: "Not found" }, 404);
    const qs = await db.select().from(schema.questions).where(eq(schema.questions.examId, id));
    const shuffled = [...qs].sort(() => Math.random() - 0.5).map((q) => ({
      id: q.id,
      questionText: q.questionText,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
    }));
    return c.json({ exam, questions: shuffled }, 200);
  })

  // ---- Attempts ----
  .post("/exams/:id/attempts", async (c) => {
    const examId = Number(c.req.param("id"));
    const body = await c.req.json<{ studentName: string; answers: Record<string, string>; timeTakenSeconds: number }>();

    const qs = await db.select().from(schema.questions).where(eq(schema.questions.examId, examId));
    let score = 0;
    for (const q of qs) {
      const given = body.answers[String(q.id)];
      if (given && given === q.correctOption) score++;
    }

    const [attempt] = await db
      .insert(schema.attempts)
      .values({
        examId,
        studentName: body.studentName,
        score,
        totalQuestions: qs.length,
        timeTakenSeconds: body.timeTakenSeconds ?? 0,
        answers: body.answers,
      })
      .returning();

    return c.json({ attempt }, 201);
  })

  .get("/attempts/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const [attempt] = await db.select().from(schema.attempts).where(eq(schema.attempts.id, id));
    if (!attempt) return c.json({ error: "Not found" }, 404);
    const [exam] = await db.select().from(schema.exams).where(eq(schema.exams.id, attempt.examId));
    const qs = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.examId, attempt.examId))
      .orderBy(schema.questions.orderIndex);
    return c.json({ attempt, exam, questions: qs }, 200);
  })

  .get("/attempts", async (c) => {
    const rows = await db.select().from(schema.attempts).orderBy(schema.attempts.createdAt);
    const exams = await db.select().from(schema.exams);
    const examMap = Object.fromEntries(exams.map((e) => [e.id, e.title]));
    const withExam = rows.map((r) => ({ ...r, examTitle: examMap[r.examId] ?? "Unknown" })).reverse();
    return c.json({ attempts: withExam }, 200);
  })

  // ---- Analytics ----
  .get("/exams/:id/analytics", async (c) => {
    const examId = Number(c.req.param("id"));
    const [exam] = await db.select().from(schema.exams).where(eq(schema.exams.id, examId));
    if (!exam) return c.json({ error: "Not found" }, 404);
    const qs = await db
      .select()
      .from(schema.questions)
      .where(eq(schema.questions.examId, examId))
      .orderBy(schema.questions.orderIndex);
    const atts = await db.select().from(schema.attempts).where(eq(schema.attempts.examId, examId));

    const avgScore = atts.length ? atts.reduce((s, a) => s + a.score, 0) / atts.length : 0;
    const avgPercent = qs.length && atts.length ? (avgScore / qs.length) * 100 : 0;

    const perQuestion = qs.map((q) => {
      let correctCount = 0;
      let answeredCount = 0;
      const optionCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
      for (const a of atts) {
        const given = (a.answers as Record<string, string>)[String(q.id)];
        if (given) {
          answeredCount++;
          optionCounts[given] = (optionCounts[given] ?? 0) + 1;
          if (given === q.correctOption) correctCount++;
        }
      }
      return {
        id: q.id,
        questionText: q.questionText,
        correctOption: q.correctOption,
        correctCount,
        answeredCount,
        optionCounts,
        accuracy: answeredCount ? (correctCount / answeredCount) * 100 : 0,
      };
    });

    return c.json(
      {
        exam,
        totalAttempts: atts.length,
        avgScore,
        avgPercent,
        totalQuestions: qs.length,
        perQuestion,
      },
      200,
    );
  });

export type AppType = typeof app;
export default app;
