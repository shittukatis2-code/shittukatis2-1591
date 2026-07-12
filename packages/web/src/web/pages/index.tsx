import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { api } from "../lib/api";
import { FileText, Clock, ListChecks, BarChart3, Upload, Trash2 } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

function Index() {
  const queryClient = useQueryClient();
  const exams = useQuery({
    queryKey: ["exams"],
    queryFn: async () => (await api.exams.$get()).json(),
  });

  const deleteExam = useMutation({
    mutationFn: async (id: number) => {
      await api.exams[":id"].$delete({ param: { id: String(id) } });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["exams"] }),
  });

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-[#0B2545] to-[#071A33] text-white">
        <div className="max-w-[1120px] mx-auto px-6 py-16 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="animate-fade-slide-up">
            <p className="text-[#D4A94B] font-semibold tracking-wide text-sm mb-2">KATIS UNIVERSITY</p>
            <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-4">
              Objective Exams,
              <br />
              Instantly Graded.
            </h1>
            <p className="text-white/70 max-w-md mb-6">
              Upload a PDF question paper, let AI extract the questions, and let students sit
              timed, randomized multiple-choice exams with instant results.
            </p>
            <Link
              to="/upload"
              className="inline-flex items-center gap-2 bg-[#D4A94B] text-[#0B2545] font-semibold px-6 py-3 rounded-full hover:brightness-105 transition"
            >
              <Upload className="w-4 h-4" /> Upload New Exam
            </Link>
          </div>
          <div className="hidden md:flex items-center justify-center w-64 h-64 rounded-full border-4 border-[#D4A94B]/30 relative animate-fade-slide-up">
            <div className="w-48 h-48 rounded-full border-4 border-[#D4A94B]/60 flex items-center justify-center">
              <FileText className="w-20 h-20 text-[#D4A94B]" />
            </div>
          </div>
        </div>
      </section>

      {/* Exam list */}
      <section className="max-w-[1120px] mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold text-[#0B2545] mb-6">Available Exams</h2>

        {exams.isLoading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-40 rounded-2xl bg-white border border-black/5 animate-pulse" />
            ))}
          </div>
        )}

        {!exams.isLoading && (exams.data?.exams?.length ?? 0) === 0 && (
          <div className="text-center py-20 bg-white rounded-2xl border border-black/5">
            <FileText className="w-10 h-10 text-[#5B6472]/40 mx-auto mb-3" />
            <p className="text-[#5B6472] mb-4">No exams yet. Upload a PDF to create your first one.</p>
            <Link to="/upload" className="text-[#0B2545] font-semibold underline underline-offset-4">
              Upload an exam
            </Link>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {exams.data?.exams?.map((exam: any, i: number) => (
            <div
              key={exam.id}
              style={{ animationDelay: `${i * 60}ms` }}
              className="animate-fade-slide-up bg-white rounded-2xl border border-black/5 shadow-sm p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-bold text-[#0B2545] leading-snug pr-2">{exam.title}</h3>
                  <button
                    onClick={() => {
                      if (confirm("Delete this exam and all its results?")) deleteExam.mutate(exam.id);
                    }}
                    className="text-[#5B6472]/50 hover:text-[#D14343] transition shrink-0"
                    title="Delete exam"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-4 text-sm text-[#5B6472] mb-5">
                  <span className="flex items-center gap-1">
                    <ListChecks className="w-4 h-4" /> {exam.questionCount} Qs
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" /> {exam.durationMinutes} min
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <Link
                  to={`/exam/${exam.id}`}
                  className="flex-1 text-center bg-[#0B2545] text-white text-sm font-semibold py-2.5 rounded-full hover:brightness-110 transition"
                >
                  Take Exam
                </Link>
                <Link
                  to={`/analytics/${exam.id}`}
                  className="flex items-center justify-center w-10 border border-[#0B2545]/20 rounded-full text-[#0B2545] hover:bg-[#0B2545]/5 transition"
                  title="Analytics"
                >
                  <BarChart3 className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Index;
