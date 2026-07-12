import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { api } from "../lib/api";
import { Loader2, ClipboardList } from "lucide-react";

export default function HistoryPage() {
  const attempts = useQuery({
    queryKey: ["attempts"],
    queryFn: async () => (await api.attempts.$get()).json(),
  });

  return (
    <div className="max-w-[1120px] mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold text-[#0B2545] mb-6">Result History</h1>

      {attempts.isLoading && (
        <div className="flex justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-[#0B2545]" />
        </div>
      )}

      {!attempts.isLoading && (attempts.data as any)?.attempts?.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border border-black/5">
          <ClipboardList className="w-10 h-10 text-[#5B6472]/40 mx-auto mb-3" />
          <p className="text-[#5B6472]">No attempts yet.</p>
        </div>
      )}

      {!attempts.isLoading && (attempts.data as any)?.attempts?.length > 0 && (
        <div className="bg-white rounded-2xl border border-black/5 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#0B2545] text-white text-left">
                <th className="px-5 py-3 font-semibold">Student</th>
                <th className="px-5 py-3 font-semibold">Exam</th>
                <th className="px-5 py-3 font-semibold">Score</th>
                <th className="px-5 py-3 font-semibold">Time Taken</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 font-semibold"></th>
              </tr>
            </thead>
            <tbody>
              {(attempts.data as any).attempts.map((a: any) => {
                const percent = Math.round((a.score / a.totalQuestions) * 100);
                return (
                  <tr key={a.id} className="border-t border-black/5 hover:bg-[#F7F8FA]">
                    <td className="px-5 py-3 font-medium text-[#101828]">{a.studentName}</td>
                    <td className="px-5 py-3 text-[#5B6472]">{a.examTitle}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`font-bold ${percent >= 50 ? "text-[#1E8E5A]" : "text-[#D14343]"}`}
                      >
                        {a.score}/{a.totalQuestions} ({percent}%)
                      </span>
                    </td>
                    <td className="px-5 py-3 text-[#5B6472]">
                      {Math.floor(a.timeTakenSeconds / 60)}m {a.timeTakenSeconds % 60}s
                    </td>
                    <td className="px-5 py-3 text-[#5B6472]">
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3">
                      <Link to={`/result/${a.id}`} className="text-[#0B2545] font-semibold underline underline-offset-4">
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
