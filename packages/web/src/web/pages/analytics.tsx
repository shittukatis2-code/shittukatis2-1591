import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Loader2, Users, Target, ListChecks } from "lucide-react";

export default function AnalyticsPage() {
  const { id } = useParams<{ id: string }>();

  const data = useQuery({
    queryKey: ["analytics", id],
    queryFn: async () => (await api.exams[":id"].analytics.$get({ param: { id } })).json(),
  });

  if (data.isLoading) {
    return (
      <div className="max-w-[1120px] mx-auto px-6 py-24 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-[#0B2545] mx-auto" />
      </div>
    );
  }

  const d = data.data as any;
  if (!d || d.error) return null;

  return (
    <div className="max-w-[1120px] mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold text-[#0B2545] mb-1">{d.exam.title}</h1>
      <p className="text-[#5B6472] mb-8">Exam Analytics</p>

      <div className="grid sm:grid-cols-3 gap-5 mb-10">
        <div className="bg-white rounded-2xl border border-black/5 p-5 flex items-center gap-4 animate-fade-slide-up">
          <span className="w-11 h-11 rounded-xl bg-[#0B2545]/10 flex items-center justify-center">
            <Users className="w-5 h-5 text-[#0B2545]" />
          </span>
          <div>
            <p className="text-2xl font-bold text-[#0B2545]">{d.totalAttempts}</p>
            <p className="text-xs text-[#5B6472]">Total Attempts</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-black/5 p-5 flex items-center gap-4 animate-fade-slide-up" style={{ animationDelay: "60ms" }}>
          <span className="w-11 h-11 rounded-xl bg-[#D4A94B]/20 flex items-center justify-center">
            <Target className="w-5 h-5 text-[#0B2545]" />
          </span>
          <div>
            <p className="text-2xl font-bold text-[#0B2545]">{d.avgPercent.toFixed(1)}%</p>
            <p className="text-xs text-[#5B6472]">Average Score</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-black/5 p-5 flex items-center gap-4 animate-fade-slide-up" style={{ animationDelay: "120ms" }}>
          <span className="w-11 h-11 rounded-xl bg-[#1E8E5A]/10 flex items-center justify-center">
            <ListChecks className="w-5 h-5 text-[#1E8E5A]" />
          </span>
          <div>
            <p className="text-2xl font-bold text-[#0B2545]">{d.totalQuestions}</p>
            <p className="text-xs text-[#5B6472]">Questions</p>
          </div>
        </div>
      </div>

      <h2 className="font-bold text-[#0B2545] mb-4">Per-Question Breakdown</h2>
      <div className="space-y-3">
        {d.perQuestion.map((q: any, idx: number) => (
          <div key={q.id} className="bg-white rounded-xl border border-black/5 p-5">
            <div className="flex items-start justify-between gap-4 mb-3">
              <p className="text-sm font-medium text-[#101828] flex-1">
                {idx + 1}. {q.questionText}
              </p>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                  q.accuracy >= 50 ? "bg-[#1E8E5A]/10 text-[#1E8E5A]" : "bg-[#D14343]/10 text-[#D14343]"
                }`}
              >
                {q.accuracy.toFixed(0)}% correct
              </span>
            </div>
            <div className="flex gap-2">
              {(["A", "B", "C", "D"] as const).map((letter) => {
                const count = q.optionCounts[letter] ?? 0;
                const pct = q.answeredCount ? (count / q.answeredCount) * 100 : 0;
                const isCorrect = q.correctOption === letter;
                return (
                  <div key={letter} className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className={isCorrect ? "font-bold text-[#1E8E5A]" : "text-[#5B6472]"}>{letter}</span>
                      <span className="text-[#5B6472]">{count}</span>
                    </div>
                    <div className="h-1.5 bg-black/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${isCorrect ? "bg-[#1E8E5A]" : "bg-[#D4A94B]"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
