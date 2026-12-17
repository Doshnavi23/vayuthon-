import { useState } from "react";
import { Award, CheckCircle2, RotateCcw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface QuizQuestion {
  q: string;
  options: string[];
  answerIdx: number;
  explanation: string;
}

const ASSESSMENTS: Record<string, QuizQuestion[]> = {
  Python: [
    { q: "Which data structure in Python is immutable?", options: ["list", "dict", "tuple", "set"], answerIdx: 2, explanation: "Tuples cannot be modified after creation." },
    { q: "What does len({'a': 1, 'b': 2}) return?", options: ["1", "2", "4", "Error"], answerIdx: 1, explanation: "len() on a dict returns the number of key-value pairs." }
  ],
  SQL: [
    { q: "Which clause filters grouped rows?", options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"], answerIdx: 1, explanation: "HAVING filters aggregated groups after GROUP BY." },
    { q: "Which JOIN returns all rows from the left table?", options: ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "SELF JOIN"], answerIdx: 1, explanation: "LEFT JOIN preserves all left-table rows." }
  ],
  "Power BI": [
    { q: "What language is used for calculated measures in Power BI?", options: ["SQL", "DAX", "Python", "MQL"], answerIdx: 1, explanation: "DAX (Data Analysis Expressions) is used for measures." }
  ]
};

export function SkillAssessment() {
  const { me, apiFetch, refreshMe } = useAuth();
  const cfg = (me?.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
  const [skill, setSkill] = useState<string>("Python");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const questions = ASSESSMENTS[skill] ?? ASSESSMENTS.Python;
  const correctCount = questions.filter((q, idx) => answers[idx] === q.answerIdx).length;
  const scorePct = Math.round((correctCount / questions.length) * 100);

  const handleSubmit = async () => {
    setSubmitted(true);
    const prevResults = (cfg.assessmentResults as Record<string, number> | undefined) ?? {};
    await apiFetch("/student/profile", {
      method: "PUT",
      body: JSON.stringify({
        portfolioConfig: {
          ...cfg,
          assessmentResults: { ...prevResults, [skill]: scorePct }
        }
      })
    }).catch(() => {});
    await refreshMe().catch(() => {});
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Award className="h-5 w-5 text-[#F59E0B]" />
            Skill Assessment Center
          </h2>
          <p className="text-xs text-slate-500">Pass with 70%+ to earn a verified skill badge in your Skill Passport.</p>
        </div>
        <select
          value={skill}
          onChange={(e) => {
            setSkill(e.target.value);
            setAnswers({});
            setSubmitted(false);
          }}
          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
        >
          {Object.keys(ASSESSMENTS).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        {questions.map((item, idx) => (
          <div key={idx} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{idx + 1}. {item.q}</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {item.options.map((opt, oIdx) => (
                <label key={oIdx} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700">
                  <input
                    type="radio"
                    name={`q-${idx}`}
                    disabled={submitted}
                    checked={answers[idx] === oIdx}
                    onChange={() => setAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                  />
                  {opt}
                </label>
              ))}
            </div>
            {submitted && (
              <p className={`mt-2 text-xs font-medium ${answers[idx] === item.answerIdx ? "text-emerald-600" : "text-amber-600"}`}>
                {item.explanation}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {submitted ? (
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0D9488]">
              <CheckCircle2 className="h-4 w-4" /> Score: {scorePct}% ({correctCount}/{questions.length})
            </span>
            <button
              type="button"
              onClick={() => { setAnswers({}); setSubmitted(false); }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retake
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void handleSubmit()}
            className="rounded-xl bg-[#3157D5] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Submit Assessment
          </button>
        )}
      </div>
    </div>
  );
}
