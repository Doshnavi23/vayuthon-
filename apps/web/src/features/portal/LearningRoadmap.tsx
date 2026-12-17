import { useState } from "react";
import { BookOpen, CheckCircle2, Sparkles } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const PLAN_DAYS = [30, 60, 90] as const;

export function LearningRoadmap() {
  const { me, apiFetch, refreshMe } = useAuth();
  const cfg = (me?.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
  const savedCompleted = Array.isArray(cfg.roadmapCompletedDays) ? (cfg.roadmapCompletedDays as number[]) : [1];

  const [role, setRole] = useState("Data Analyst");
  const [planDays, setPlanDays] = useState<30 | 60 | 90>(30);
  const [completedDays, setCompletedDays] = useState<number[]>(savedCompleted);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const milestones = [
    { day: 1, week: 1, title: `${role}: Core Foundations & SQL/Python Setup`, resource: "https://roadmap.sh" },
    { day: 2, week: 2, title: "Hands-on Data Cleaning & Mini Project", resource: "https://www.kaggle.com/learn" },
    { day: 3, week: 3, title: "Intermediate Concepts & Case Study", resource: "https://nptel.ac.in" },
    { day: 4, week: 4, title: "Portfolio Project + Skill Assessment Prep", resource: "https://swayam.gov.in" },
    { day: 5, week: 5, title: "Mock Interview & Resume Tailoring", resource: "https://roadmap.sh" }
  ];

  const toggleDay = async (day: number) => {
    const next = completedDays.includes(day) ? completedDays.filter((d) => d !== day) : [...completedDays, day];
    setCompletedDays(next);
    await apiFetch("/student/profile", {
      method: "PUT",
      body: JSON.stringify({ portfolioConfig: { ...cfg, roadmapCompletedDays: next } })
    }).catch(() => {});
    await refreshMe().catch(() => {});
  };

  const generateAdvice = async () => {
    setLoadingAi(true);
    try {
      const res = await apiFetch<{ mode: string; model?: string; reply: string }>("/workflows/ai-assist", {
        method: "POST",
        body: JSON.stringify({
          prompt: `Create a concise ${planDays}-day learning milestone summary for a student targeting ${role}.`,
          language: "English"
        })
      });
      setAiAdvice(`[${res.mode}] ${res.reply}`);
    } catch {
      setAiAdvice(`Focus on daily 1-hour practice for ${role}: Week 1 fundamentals, Week 2–3 mini-project, Week 4 assessment & mock interview.`);
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <BookOpen className="h-5 w-5 text-[#1E40AF]" />
            Personalized {planDays}-Day Learning Roadmap
          </h2>
          <p className="text-xs text-slate-500">
            Progress: {completedDays.length}/{milestones.length} milestones completed
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            <option>Data Analyst</option>
            <option>Software Engineer</option>
            <option>AI / ML Engineer</option>
            <option>Cloud &amp; DevOps Engineer</option>
          </select>
          {PLAN_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setPlanDays(d)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                planDays === d ? "bg-[#3157D5] text-white" : "border border-slate-200 dark:border-slate-700"
              }`}
            >
              {d}d
            </button>
          ))}
          <button
            type="button"
            disabled={loadingAi}
            onClick={generateAdvice}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {loadingAi ? "Generating..." : "AI Plan"}
          </button>
        </div>
      </div>

      {aiAdvice && (
        <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-slate-700 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-slate-200">
          {aiAdvice}
        </div>
      )}

      <ul className="space-y-2.5">
        {milestones.map((m) => {
          const done = completedDays.includes(m.day);
          return (
            <li key={m.day} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{m.title}</p>
                <p className="text-[11px] text-slate-500">
                  Week {m.week} •{" "}
                  <a href={m.resource} target="_blank" rel="noreferrer" className="text-[#3157D5] underline">
                    Verified Resource
                  </a>
                </p>
              </div>
              <button
                type="button"
                onClick={() => void toggleDay(m.day)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  done ? "bg-emerald-600 text-white" : "border border-slate-300 dark:border-slate-700"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {done ? "Completed" : "Mark Done"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
