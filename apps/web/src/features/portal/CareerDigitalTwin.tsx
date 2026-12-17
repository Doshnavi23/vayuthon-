import { useMemo, useState } from "react";
import { Award, Briefcase, FolderGit2, Sparkles, TrendingUp } from "lucide-react";
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { useAuth } from "../../context/AuthContext";

const ROLE_REQUIREMENTS: Record<string, string[]> = {
  "Data Analyst": ["Python", "SQL", "Power BI", "Excel", "Data Visualization", "Statistics"],
  "Software Engineer": ["TypeScript", "React", "Node.js", "SQL", "Git", "Docker"],
  "AI / ML Engineer": ["Python", "Machine Learning", "SQL", "Pandas", "TensorFlow", "Statistics"],
  "Cloud & DevOps Engineer": ["Linux", "Docker", "Kubernetes", "AWS", "CI/CD", "Terraform"]
};

export function CareerDigitalTwin() {
  const { me } = useAuth();
  const cfg = (me?.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
  const savedSkills = Array.isArray(cfg.technicalSkills) ? (cfg.technicalSkills as string[]) : [];
  const softSkills = Array.isArray(cfg.softSkills) ? (cfg.softSkills as string[]) : [];
  const projects = Array.isArray(cfg.projects) ? cfg.projects : [];
  const internships = Array.isArray(cfg.internships) ? cfg.internships : [];
  const certs = Array.isArray(cfg.certifications) ? cfg.certifications : [];
  const targetRoles = (me?.studentProfile?.target_roles as string[] | undefined) ?? [];

  const [selectedRole, setSelectedRole] = useState(
    ROLE_REQUIREMENTS[targetRoles[0]] ? targetRoles[0] : "Data Analyst"
  );
  const [whatIfSkills, setWhatIfSkills] = useState<string[]>([]);
  const [simProject, setSimProject] = useState(false);
  const [simCert, setSimCert] = useState(false);
  const [simInternship, setSimInternship] = useState(false);

  const required = ROLE_REQUIREMENTS[selectedRole] ?? ROLE_REQUIREMENTS["Data Analyst"];
  const baseSet = useMemo(() => new Set(savedSkills.map((s) => s.toLowerCase())), [savedSkills]);
  const simSet = useMemo(
    () => new Set([...savedSkills, ...whatIfSkills].map((s) => s.toLowerCase())),
    [savedSkills, whatIfSkills]
  );

  const baseMatched = required.filter((r) => baseSet.has(r.toLowerCase()));
  const simMatched = required.filter((r) => simSet.has(r.toLowerCase()));
  const missing = required.filter((r) => !simSet.has(r.toLowerCase()));
  const transferable = savedSkills.filter((s) => !required.some((r) => r.toLowerCase() === s.toLowerCase()));

  const baseCompatibility = Math.round((baseMatched.length / required.length) * 100);
  const expBonus = (simProject ? 5 : 0) + (simCert ? 4 : 0) + (simInternship ? 8 : 0);
  const simCompatibility = Math.min(100, Math.round((simMatched.length / required.length) * 100) + expBonus);

  const readinessScore = Math.min(
    100,
    Math.round(
      baseCompatibility * 0.5 +
        Math.min(20, projects.length * 7) +
        Math.min(15, internships.length * 10) +
        Math.min(10, certs.length * 5) +
        Math.min(5, softSkills.length * 1)
    )
  );

  const radarData = required.map((skill) => ({
    skill,
    current: baseSet.has(skill.toLowerCase()) ? 85 : 20,
    simulated: simSet.has(skill.toLowerCase()) ? 85 : 20
  }));

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-5 w-5 text-[#1E40AF]" />
              AI Career Digital Twin
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Deterministic analysis of your skills, projects ({projects.length}), internships ({internships.length}), and certifications ({certs.length}).
            </p>
          </div>
          <select
            value={selectedRole}
            onChange={(e) => {
              setSelectedRole(e.target.value);
              setWhatIfSkills([]);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            {Object.keys(ROLE_REQUIREMENTS).map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-xs text-slate-500">Overall Readiness</p>
            <p className="mt-1 text-2xl font-bold text-[#1E40AF]">{readinessScore}%</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-xs text-slate-500">Current Role Match</p>
            <p className="mt-1 text-2xl font-bold text-[#0D9488]">{baseCompatibility}%</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-xs text-slate-500">Simulated Match</p>
            <p className="mt-1 text-2xl font-bold text-[#F59E0B]">{simCompatibility}%</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="text-xs text-slate-500">Missing Core Skills</p>
            <p className="mt-1 text-xs font-semibold text-amber-600">{missing.join(", ") || "None"}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Skill Radar (Current vs Simulated)</p>
            <ResponsiveContainer width="100%" height="90%">
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="skill" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Radar name="Current" dataKey="current" stroke="#1E40AF" fill="#1E40AF" fillOpacity={0.25} />
                <Radar name="Simulated" dataKey="simulated" stroke="#0D9488" fill="#0D9488" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <TrendingUp className="h-4 w-4 text-[#0D9488]" />
              What-If Career Simulator (Does not modify saved profile)
            </p>
            <div className="flex flex-wrap gap-2">
              {required.map((skill) => {
                const active = simSet.has(skill.toLowerCase());
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() =>
                      setWhatIfSkills((prev) =>
                        prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
                      )
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? "bg-[#0D9488] text-white"
                        : "border border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    }`}
                  >
                    + {skill}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setSimProject((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                  simProject ? "border-[#3157D5] bg-blue-50 text-[#1E40AF]" : "border-slate-200 dark:border-slate-700"
                }`}
              >
                <FolderGit2 className="h-3.5 w-3.5" /> +1 Project
              </button>
              <button
                type="button"
                onClick={() => setSimCert((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                  simCert ? "border-[#3157D5] bg-blue-50 text-[#1E40AF]" : "border-slate-200 dark:border-slate-700"
                }`}
              >
                <Award className="h-3.5 w-3.5" /> +1 Certification
              </button>
              <button
                type="button"
                onClick={() => setSimInternship((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold ${
                  simInternship ? "border-[#3157D5] bg-blue-50 text-[#1E40AF]" : "border-slate-200 dark:border-slate-700"
                }`}
              >
                <Briefcase className="h-3.5 w-3.5" /> +1 Internship
              </button>
            </div>

            {transferable.length > 0 && (
              <p className="text-[11px] text-slate-500">
                <strong>Transferable skills:</strong> {transferable.slice(0, 6).join(", ")}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
