import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api";
import { UploadCloud, Loader2, CheckCircle2, Trash2, Plus } from "lucide-react";

type DraftQuestion = {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
};

export default function UploadPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<"idle" | "uploading" | "parsing" | "review" | "saving">("idle");
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(20);
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);

  const parseMutation = useMutation({
    mutationFn: async (f: File) => {
      setStage("uploading");
      const presign = await api.upload.presign.$post({
        json: { filename: f.name, contentType: f.type || "application/pdf" },
      });
      const { url, key } = await presign.json();

      await fetch(url, { method: "PUT", body: f, headers: { "Content-Type": f.type || "application/pdf" } });

      setStage("parsing");
      const res = await api.exams.parse.$post({ json: { key } });
      if (!res.ok) {
        const err = await res.json();
        throw new Error((err as any).error ?? "Failed to parse PDF");
      }
      return res.json();
    },
    onSuccess: (data: any) => {
      setTitle(data.title ?? "Untitled Exam");
      setQuestions(data.questions ?? []);
      setStage("review");
    },
    onError: (e: any) => {
      setError(e.message ?? "Something went wrong parsing the PDF");
      setStage("idle");
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      setStage("saving");
      const res = await api.exams.$post({
        json: { title, durationMinutes: Number(duration), questions },
      });
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["exams"] });
      navigate(`/exam/${data.exam.id}`);
    },
    onError: () => setStage("review"),
  });

  const handleFile = (f: File | null) => {
    if (!f) return;
    setError(null);
    setFile(f);
    parseMutation.mutate(f);
  };

  const updateQuestion = (idx: number, patch: Partial<DraftQuestion>) => {
    setQuestions((qs) => qs.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  };

  const removeQuestion = (idx: number) => {
    setQuestions((qs) => qs.filter((_, i) => i !== idx));
  };

  const addQuestion = () => {
    setQuestions((qs) => [
      ...qs,
      { questionText: "", optionA: "", optionB: "", optionC: "", optionD: "", correctOption: "A" },
    ]);
  };

  return (
    <div className="max-w-[1120px] mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold text-[#0B2545] mb-2">Upload Exam PDF</h1>
      <p className="text-[#5B6472] mb-8">
        Upload a PDF containing numbered objective questions (A-D options). AI will extract the
        questions and answer key automatically.
      </p>

      {stage === "idle" && (
        <label className="block cursor-pointer border-2 border-dashed border-[#0B2545]/25 rounded-2xl bg-white hover:bg-[#0B2545]/5 transition p-14 text-center">
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
          <UploadCloud className="w-10 h-10 text-[#0B2545]/50 mx-auto mb-3" />
          <p className="font-semibold text-[#0B2545]">Click to select a PDF file</p>
          <p className="text-sm text-[#5B6472] mt-1">Objective questions with options A-D</p>
          {error && <p className="text-sm text-[#D14343] mt-4">{error}</p>}
        </label>
      )}

      {(stage === "uploading" || stage === "parsing") && (
        <div className="bg-white rounded-2xl border border-black/5 p-14 text-center">
          <Loader2 className="w-8 h-8 text-[#D4A94B] mx-auto mb-4 animate-spin" />
          <p className="font-semibold text-[#0B2545]">
            {stage === "uploading" ? "Uploading PDF..." : "AI is reading and extracting questions..."}
          </p>
          <p className="text-sm text-[#5B6472] mt-1">{file?.name}</p>
        </div>
      )}

      {(stage === "review" || stage === "saving") && (
        <div>
          <div className="bg-white rounded-2xl border border-black/5 p-6 mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <CheckCircle2 className="w-6 h-6 text-[#1E8E5A] shrink-0" />
            <div className="flex-1 grid sm:grid-cols-2 gap-4 w-full">
              <div>
                <label className="text-xs font-semibold text-[#5B6472] uppercase tracking-wide">Exam Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full mt-1 border border-black/10 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#D4A94B]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#5B6472] uppercase tracking-wide">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="w-full mt-1 border border-black/10 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#D4A94B]"
                />
              </div>
            </div>
          </div>

          <p className="text-sm text-[#5B6472] mb-4">
            {questions.length} question{questions.length !== 1 ? "s" : ""} extracted. Review and edit before
            publishing.
          </p>

          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-black/5 p-5">
                <div className="flex items-start gap-3 mb-3">
                  <span className="w-7 h-7 rounded-full bg-[#D4A94B] text-[#0B2545] text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <textarea
                    value={q.questionText}
                    onChange={(e) => updateQuestion(idx, { questionText: e.target.value })}
                    className="flex-1 border border-black/10 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-[#D4A94B]"
                    rows={2}
                  />
                  <button
                    onClick={() => removeQuestion(idx)}
                    className="text-[#5B6472]/50 hover:text-[#D14343] transition mt-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 pl-10">
                  {(["A", "B", "C", "D"] as const).map((letter) => {
                    const key = `option${letter}` as keyof DraftQuestion;
                    const isCorrect = q.correctOption === letter;
                    return (
                      <div
                        key={letter}
                        className={`flex items-center gap-2 border rounded-lg px-2 py-1.5 ${
                          isCorrect ? "border-[#1E8E5A] bg-[#1E8E5A]/5" : "border-black/10"
                        }`}
                      >
                        <button
                          onClick={() => updateQuestion(idx, { correctOption: letter })}
                          className={`w-6 h-6 shrink-0 rounded-full text-xs font-bold flex items-center justify-center transition ${
                            isCorrect ? "bg-[#1E8E5A] text-white" : "bg-[#0B2545]/10 text-[#0B2545]"
                          }`}
                          title="Mark as correct answer"
                        >
                          {letter}
                        </button>
                        <input
                          value={q[key]}
                          onChange={(e) => updateQuestion(idx, { [key]: e.target.value } as any)}
                          className="flex-1 text-sm focus:outline-none min-w-0"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={addQuestion}
            className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#0B2545] border border-dashed border-[#0B2545]/30 rounded-lg px-4 py-2.5 hover:bg-[#0B2545]/5 transition"
          >
            <Plus className="w-4 h-4" /> Add question
          </button>

          <div className="sticky bottom-4 mt-8 flex justify-end">
            <button
              disabled={!title || questions.length === 0 || stage === "saving"}
              onClick={() => saveMutation.mutate()}
              className="bg-[#0B2545] text-white font-semibold px-8 py-3 rounded-full hover:brightness-110 transition disabled:opacity-40 flex items-center gap-2 shadow-lg"
            >
              {stage === "saving" && <Loader2 className="w-4 h-4 animate-spin" />}
              Publish Exam
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
