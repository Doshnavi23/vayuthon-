import { useState } from "react";
import { MessageSquare, Mic, Send } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const QUESTIONS: Record<string, string[]> = {
  Technical: [
    "Explain the difference between INNER JOIN and LEFT JOIN in SQL.",
    "How would you handle missing values in a dataset before modeling?"
  ],
  HR: [
    "Tell me about yourself and why you are interested in this role.",
    "Describe a challenge you faced in a team project and how you resolved it."
  ],
  "Resume-based": [
    "Walk me through your strongest project on your resume and its measurable impact.",
    "Which technical skill on your resume are you most confident applying in production?"
  ]
};

export function MockInterview() {
  const { apiFetch } = useAuth();
  const [type, setType] = useState<"Technical" | "HR" | "Resume-based">("Technical");
  const [level, setLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");
  const [language, setLanguage] = useState<"English" | "Telugu" | "Hindi">("English");
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [history, setHistory] = useState<Array<{ q: string; a: string; feedback: string }>>([]);
  const [evaluating, setEvaluating] = useState(false);

  const currentQuestion = QUESTIONS[type][qIdx % QUESTIONS[type].length];

  const handleSubmit = async () => {
    if (!answer.trim()) return;
    setEvaluating(true);
    let feedback = "Clear structure. Add one concrete metric or example to strengthen your answer.";
    try {
      const res = await apiFetch<{ mode: string; model?: string; reply: string }>("/workflows/ai-assist", {
        method: "POST",
        body: JSON.stringify({
          prompt: `Evaluate this ${level} ${type} interview answer in ${language}. Question: "${currentQuestion}". Answer: "${answer}". Give concise constructive feedback.`,
          language
        })
      });
      feedback = `[${res.mode}] ${res.reply}`;
    } catch {
      // keep deterministic fallback feedback
    } finally {
      setHistory((prev) => [{ q: currentQuestion, a: answer.trim(), feedback }, ...prev]);
      setAnswer("");
      setQIdx((i) => i + 1);
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <MessageSquare className="h-5 w-5 text-[#0D9488]" />
          AI Mock Interview
        </h2>
        <div className="flex flex-wrap gap-2 text-xs">
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
            <option value="Technical">Technical</option>
            <option value="HR">HR</option>
            <option value="Resume-based">Resume-based</option>
          </select>
          <select value={level} onChange={(e) => setLevel(e.target.value as typeof level)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <select value={language} onChange={(e) => setLanguage(e.target.value as typeof language)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
            <option value="English">English</option>
            <option value="Telugu">Telugu</option>
            <option value="Hindi">Hindi</option>
          </select>
        </div>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E40AF]">{type} • {level}</p>
        <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{currentQuestion}</p>
      </div>

      <div className="space-y-2">
        <textarea
          rows={3}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type your interview answer here..."
          className="w-full rounded-xl border border-slate-300 p-3 text-xs dark:border-slate-700 dark:bg-slate-950"
        />
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <Mic className="h-3.5 w-3.5" /> Voice input supported via browser dictation
          </span>
          <button
            type="button"
            disabled={evaluating || !answer.trim()}
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#3157D5] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5" />
            {evaluating ? "Evaluating..." : "Submit Answer"}
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Interview History ({history.length})</h3>
          {history.map((h, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
              <p className="font-semibold text-slate-900 dark:text-white">Q: {h.q}</p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">Your Answer: {h.a}</p>
              <p className="mt-1.5 font-medium text-[#0D9488]">Feedback: {h.feedback}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
