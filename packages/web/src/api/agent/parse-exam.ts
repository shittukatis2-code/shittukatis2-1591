import { generateObject } from "ai";
import dedent from "dedent";
import z from "zod";
import { gateway } from "./gateway";

const questionSchema = z.object({
  questionText: z.string().describe("The full question text, without the leading number"),
  optionA: z.string(),
  optionB: z.string(),
  optionC: z.string(),
  optionD: z.string(),
  correctOption: z.enum(["A", "B", "C", "D"]).describe(
    "The correct answer letter. Determine this from an answer key in the document if present; otherwise use your best subject-matter judgement.",
  ),
});

const examSchema = z.object({
  title: z.string().describe("A short exam title inferred from the document content/header"),
  questions: z.array(questionSchema),
});

export async function parseExamFromText(pdfText: string) {
  const { object } = await generateObject({
    model: gateway("anthropic/claude-sonnet-4.6"),
    schema: examSchema,
    prompt: dedent`
      You are extracting objective (multiple-choice) exam questions from raw PDF text below.
      The document contains numbered questions, each with 4 options (A-D), and may contain an answer key
      (e.g. a list like "1. C  2. A ..." or "ANSWERS" section) usually at the end.

      Rules:
      - Extract every question you can find, in order.
      - Strip question numbers and option letter prefixes from the text/options themselves.
      - If an answer key exists in the document, use it to set correctOption precisely by matching question numbers.
      - If no answer key exists, infer the most likely correct answer using subject knowledge.
      - Ignore headers/footers, page numbers, and instructions unrelated to questions.

      RAW PDF TEXT:
      """
      ${pdfText.slice(0, 60000)}
      """
    `,
  });

  return object;
}
