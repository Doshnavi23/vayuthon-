import { useMemo } from "react";
import { Compass } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface OpportunityLike {
  id: string;
  title: string;
  category: string;
  location?: string | null;
  required_skills?: string[] | null;
}

export function SmartMatching({
  opportunities,
  onApply
}: {
  opportunities: OpportunityLike[];
  onApply: (id: string) => void;
}) {
  const { me } = useAuth();
  const cfg = (me?.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
  const studentSkills = useMemo(
    () => new Set((Array.isArray(cfg.technicalSkills) ? (cfg.technicalSkills as string[]) : []).map((s) => s.toLowerCase())),
    [cfg.technicalSkills]
  );

  const ranked = useMemo(() => {
    return opportunities
      .map((op) => {
        const req = Array.isArray(op.required_skills) ? op.required_skills : [];
        const matched = req.filter((r) => studentSkills.has(r.toLowerCase()));
        const missing = req.filter((r) => !studentSkills.has(r.toLowerCase()));
        const score = req.length > 0 ? Math.round((matched.length / req.length) * 100) : 50;
        return { ...op, matched, missing, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [opportunities, studentSkills]);

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
        <Compass className="h-5 w-5 text-[#3157D5]" />
        Smart Opportunity Matching
      </h2>
      {ranked.length === 0 ? (
        <p className="text-xs text-slate-500">No published opportunities available yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ranked.map((op) => (
            <div key={op.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{op.title}</p>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-[#0D9488]">
                  {op.score}% match
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">{op.category} • {op.location || "India"}</p>
              {op.missing.length > 0 && (
                <p className="mt-2 text-[11px] text-amber-600">Missing: {op.missing.join(", ")}</p>
              )}
              <button
                type="button"
                onClick={() => onApply(op.id)}
                className="mt-3 rounded-lg bg-[#3157D5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Apply Now
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
