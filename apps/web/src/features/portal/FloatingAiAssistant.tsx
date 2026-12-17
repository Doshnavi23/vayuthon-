import { useState, type FormEvent } from "react";
import { MessageSquare, Send, Sparkles, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function FloatingAiAssistant() {
  const { apiFetch } = useAuth();
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<"en" | "te" | "hi">("en");
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<{ mode: string; model?: string; text: string } | null>(null);

  async function handleAsk(e: FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const data = await apiFetch<{ mode: string; model?: string; reply: string }>(
        "/workflows/ai-assist",
        {
          method: "POST",
          body: JSON.stringify({ prompt: prompt.trim(), language })
        }
      );
      setReply({ mode: data.mode, model: data.model, text: data.reply });
    } catch (err) {
      setReply({
        mode: "error",
        text: err instanceof Error ? err.message : "Unable to reach AI Assistant."
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-800">
            <span className="flex items-center gap-1.5 text-xs font-bold text-[#1E40AF]">
              <Sparkles className="h-4 w-4" />
              AI Career Assistant
            </span>
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as "en" | "te" | "hi")}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="en">English</option>
                <option value="te">Telugu</option>
                <option value="hi">Hindi</option>
              </select>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {reply && (
            <div className="mt-3 max-h-48 overflow-y-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-950 dark:text-slate-300">
              <span className="mb-1 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-[#0D9488] dark:bg-teal-950/50">
                {reply.mode === "gemini_live" ? `Live Gemini (${reply.model})` : "Rule-based Fallback"}
              </span>
              <p className="whitespace-pre-wrap leading-relaxed">{reply.text}</p>
            </div>
          )}

          <form onSubmit={handleAsk} className="mt-3 flex gap-2">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask about skills, resume, or interviews..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#1E40AF] px-3 py-2 text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#1E40AF] px-4 py-3 text-xs font-semibold text-white shadow-lg hover:bg-blue-800"
        >
          <MessageSquare className="h-4 w-4" />
          AI Assistant
        </button>
      )}
    </div>
  );
}
