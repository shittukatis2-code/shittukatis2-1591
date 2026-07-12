import { useParams, Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Loader2, CheckCircle2, XCircle, Home, History } from "lucide-react";

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();

  const data = useQuery({
    queryKey: ["attempt", id],
    queryFn: async () => (await api.attempts[":id"].$get({ param: { id } })).json(),
  });

  if (data.isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#0B2545] mx-auto" />
      </div>
    );
  }

  const attempt = (data.data as any)?.attempt;
  const exam = (data.data as any)?.exam;
  const questions = (data.data as any)?.questions ?? [];
  if (!attempt) return null;

  const percent = Math.round((attempt.score / attempt.totalQuestions) * 100);
  const passed = percent >= 50;
  const circumference = 2 * Math.PI * 54;
  const dash = (percent / 100) * circumference;

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <div className="bg-white rounded-2xl border border-black/5 p-8 text-center mb-8 animate-fade-slide-up">
        <p className="text-sm text-[#5B6472] mb-1">{exam?.title}</p>
        <h1 className="text-xl font-bold text-[#0B2545] mb-6">Result for {attempt.studentName}</h1>

        <div className="relative w-40 h-40 mx-auto mb-6">
          <svg viewBox="0 0 120 120" className="w-40 h-40 -rotate-90">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#0B254511" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke={passed ? "#1E8E5A" : "#D14343"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-[#0B2545]">{percent}%</span>
            <span className="text-xs text-[#5B6472]">
              {attempt.score}/{attempt.totalQuestions}
            </span>
          </div>
        </div>

        <p className={`font-semibold mb-6 ${passed ? "text-[#1E8E5A]" : "text-[#D14343]"}`}>
          {passed ? "Passed" : "Needs Improvement"}
        </p>

        <div className="flex gap-3 justify-center">
          <Link
            to="/"
            className="flex items-center gap-2 border border-[#0B2545]/20 text-[#0B2545] font-semibold px-5 py-2.5 rounded-full hover:bg-[#0B2545]/5 transition"
          >
            <Home className="w-4 h-4" /> Exams
          </Link>
          <Link
            to="/history"
            className="flex items-center gap-2 bg-[#0B2545] text-white font-semibold px-5 py-2.5 rounded-full hover:brightness-110 transition"
          >
            <History className="w-4 h-4" /> History
          </Link>
        </div>
      </div>

      <h2 className="font-bold text-[#0B2545] mb-4">Answer Review</h2>
      <div className="space-y-3">
        {questions.map((q: any, idx: number) => {
          const given = attempt.answers[String(q.id)];
          const correct = given === q.correctOption;
          return (
            <div key={q.id} className="bg-white rounded-xl border border-black/5 p-4">
              <div className="flex items-start gap-2 mb-2">
                {correct ? (
                  <CheckCircle2 className="w-5 h-5 text-[#1E8E5A] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#D14343] shrink-0 mt-0.5" />
                )}
                <p className="text-sm font-medium text-[#101828]">
                  {idx + 1}. {q.questionText}
                </p>
              </div>
              <div className="pl-7 text-sm space-y-1">
                <p className={correct ? "text-[#1E8E5A]" : "text-[#D14343]"}>
                  Your answer: {given ? `${given}. ${q[`option${given}`]}` : "Not answered"}
                </p>
                {!correct && (
                  <p className="text-[#1E8E5A]">
                    Correct answer: {q.correctOption}. {q[`option${q.correctOption}`]}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
