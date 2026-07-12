import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Clock, Loader2, ChevronLeft, ChevronRight } from "lucide-react";

function formatTime(sec: number) {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, "0");
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export default function ExamPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const [started, setStarted] = useState(false);
  const [studentName, setStudentName] = useState("");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const autoSubmitted = useRef(false);

  const examData = useQuery({
    queryKey: ["exam-meta", id],
    queryFn: async () => (await api.exams[":id"].$get({ param: { id } })).json(),
  });

  const takeData = useQuery({
    queryKey: ["exam-take", id, started],
    queryFn: async () => (await api.exams[":id"].take.$get({ param: { id } })).json(),
    enabled: started,
  });

  useEffect(() => {
    if (takeData.data && "exam" in takeData.data && secondsLeft === null) {
      setSecondsLeft((takeData.data.exam as any).durationMinutes * 60);
      startTimeRef.current = Date.now();
    }
  }, [takeData.data]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const timeTakenSeconds = Math.round((Date.now() - startTimeRef.current) / 1000);
      const res = await api.exams[":id"].attempts.$post({
        param: { id },
        json: { studentName, answers, timeTakenSeconds },
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["attempts"] });
      navigate(`/result/${data.attempt.id}`);
    },
  });

  useEffect(() => {
    if (secondsLeft === null || submitMutation.isPending) return;
    if (secondsLeft <= 0) {
      if (!autoSubmitted.current) {
        autoSubmitted.current = true;
        submitMutation.mutate();
      }
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => (s ?? 0) - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, submitMutation.isPending]);

  const questions = (takeData.data as any)?.questions ?? [];
  const q = questions[current];
  const progress = questions.length ? ((current + 1) / questions.length) * 100 : 0;
  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);

  if (!started) {
    return (
      <div className="max-w-md mx-auto px-6 py-20">
        {examData.isLoading ? (
          <Loader2 className="w-6 h-6 animate-spin text-[#0B2545] mx-auto" />
        ) : (
          <div className="bg-white rounded-2xl border border-black/5 p-8 text-center animate-fade-slide-up">
            <h1 className="text-xl font-bold text-[#0B2545] mb-1">{(examData.data as any)?.exam?.title}</h1>
            <p className="text-sm text-[#5B6472] mb-6">
              {(examData.data as any)?.questions?.length} questions ·{" "}
              {(examData.data as any)?.exam?.durationMinutes} minutes
            </p>
            <input
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter your full name"
              className="w-full border border-black/10 rounded-lg px-4 py-2.5 mb-4 focus:outline-none focus:ring-2 focus:ring-[#D4A94B]"
            />
            <button
              disabled={!studentName.trim()}
              onClick={() => setStarted(true)}
              className="w-full bg-[#0B2545] text-white font-semibold py-3 rounded-full hover:brightness-110 transition disabled:opacity-40"
            >
              Start Exam
            </button>
          </div>
        )}
      </div>
    );
  }

  if (takeData.isLoading || !q) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#0B2545] mx-auto" />
      </div>
    );
  }

  const critical = (secondsLeft ?? 0) <= 60;

  return (
    <div>
      <div className="h-1 bg-black/5">
        <div className="h-1 bg-[#D4A94B] transition-all" style={{ width: `${progress}%` }} />
      </div>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <span className="text-sm text-[#5B6472]">
            Question {current + 1} / {questions.length} · {answeredCount} answered
          </span>
          <span
            className={`flex items-center gap-1.5 font-mono font-bold px-3 py-1.5 rounded-full text-sm ${
              critical ? "bg-[#D14343] text-white animate-pulse-danger" : "bg-[#D4A94B]/20 text-[#0B2545]"
            }`}
          >
            <Clock className="w-4 h-4" /> {formatTime(secondsLeft ?? 0)}
          </span>
        </div>

        <div key={q.id} className="bg-white rounded-2xl border border-black/5 p-6 animate-fade-slide-up">
          <div className="flex items-start gap-3 mb-5">
            <span className="w-8 h-8 rounded-full bg-[#0B2545] text-[#D4A94B] text-sm font-bold flex items-center justify-center shrink-0">
              {current + 1}
            </span>
            <p className="font-medium text-[#101828] leading-relaxed pt-0.5">{q.questionText}</p>
          </div>
          <div className="space-y-2.5">
            {(["A", "B", "C", "D"] as const).map((letter) => {
              const text = q[`option${letter}`];
              const selected = answers[q.id] === letter;
              return (
                <button
                  key={letter}
                  onClick={() => setAnswers((a) => ({ ...a, [q.id]: letter }))}
                  className={`w-full flex items-center gap-3 text-left border rounded-xl px-4 py-3 transition ${
                    selected
                      ? "border-[#0B2545] bg-[#0B2545]/5"
                      : "border-black/10 hover:border-[#0B2545]/30"
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                      selected ? "bg-[#0B2545] text-white" : "bg-black/5 text-[#0B2545]"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-sm text-[#101828]">{text}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between mt-6">
          <button
            disabled={current === 0}
            onClick={() => setCurrent((c) => c - 1)}
            className="flex items-center gap-1 text-sm font-semibold text-[#0B2545] disabled:opacity-30 px-4 py-2"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          {current === questions.length - 1 ? (
            <button
              disabled={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
              className="flex items-center gap-2 bg-[#1E8E5A] text-white font-semibold px-6 py-2.5 rounded-full hover:brightness-110 transition disabled:opacity-50"
            >
              {submitMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Submit Exam
            </button>
          ) : (
            <button
              onClick={() => setCurrent((c) => c + 1)}
              className="flex items-center gap-1 text-sm font-semibold text-[#0B2545] px-4 py-2"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2 mt-8">
          {questions.map((qq: any, i: number) => (
            <button
              key={qq.id}
              onClick={() => setCurrent(i)}
              className={`w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center transition ${
                i === current
                  ? "bg-[#0B2545] text-white"
                  : answers[qq.id]
                    ? "bg-[#D4A94B]/30 text-[#0B2545]"
                    : "bg-black/5 text-[#5B6472]"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
