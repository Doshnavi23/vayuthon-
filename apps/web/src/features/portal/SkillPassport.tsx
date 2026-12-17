import { ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function SkillPassport() {
  const { me } = useAuth();
  const cfg = (me?.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
  const declaredSkills = Array.isArray(cfg.technicalSkills) ? (cfg.technicalSkills as string[]) : [];
  const assessmentResults = (cfg.assessmentResults as Record<string, number> | undefined) ?? {};
  const passedSkills = Object.entries(assessmentResults)
    .filter(([, score]) => score >= 70)
    .map(([skill, score]) => ({ skill, score }));

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-5 w-5 text-[#0D9488]" />
            Verified Skill Passport
          </h2>
          <p className="text-xs text-slate-500">
            Distinguishes self-declared skills from assessment-passed credentials.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700"
        >
          Print / Save PDF
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600">Assessment-Verified Badges ({passedSkills.length})</h3>
          {passedSkills.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Complete an assessment with 70%+ to earn your first verified badge.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              {passedSkills.map((p) => (
                <span key={p.skill} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  ✓ {p.skill} ({p.score}%)
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Self-Declared &amp; Resume Skills ({declaredSkills.length})</h3>
          {declaredSkills.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Add skills in My Profile or import your resume.</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {declaredSkills.map((s) => (
                <span key={s} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
