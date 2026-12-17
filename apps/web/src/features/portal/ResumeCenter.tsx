import { useCallback, useEffect, useState } from "react";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { CheckCircle2, Copy, Download, Edit2, FileText, Plus, Printer, Sparkles, Star, Target, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { StudentMethodSelector, type ExtractedResumeData } from "../onboarding/StudentMethodSelector";

const TEMPLATES = [
  { id: "ats-classic", name: "ATS Classic" },
  { id: "modern-professional", name: "Modern Professional" },
  { id: "minimal-corporate", name: "Minimal Corporate" },
  { id: "technical-developer", name: "Technical Developer" },
  { id: "fresher-internship", name: "Fresher & Internship" }
];

interface ResumeRecord {
  id: string;
  title: string;
  template_id: string;
  is_primary: boolean;
  updated_at: string;
}

export function ResumeCenter() {
  const { me, apiFetch, refreshMe } = useAuth();
  const [subTab, setSubTab] = useState<"resumes" | "import" | "builder" | "ats" | "jd">("resumes");
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState("My Primary Resume");
  const [templateId, setTemplateId] = useState("ats-classic");
  const [atsResult, setAtsResult] = useState<{
    score: number;
    formula: string;
    suggestions: string[];
  } | null>(null);

  const [jdText, setJdText] = useState("");
  const [jdResult, setJdResult] = useState<{
    matchingSkills: string[];
    missingSkills: string[];
    keywordCoveragePercent: number;
  } | null>(null);

  const cfg = (me?.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
  const skills = Array.isArray(cfg.technicalSkills) ? (cfg.technicalSkills as string[]) : [];
  const edu = Array.isArray(cfg.educationHistory) ? cfg.educationHistory : [];
  const projects = Array.isArray(cfg.projects) ? cfg.projects : [];
  const internships = Array.isArray(cfg.internships) ? cfg.internships : [];

  const loadResumes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ resumes: ResumeRecord[] }>("/resumes");
      setResumes(data.resumes);
    } catch {
      // ignore if empty
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadResumes();
  }, [loadResumes]);

  async function handleSaveResume() {
    setLoading(true);
    try {
      await apiFetch("/resumes", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim() || "Untitled Resume",
          templateId,
          isPrimary: resumes.length === 0,
          content: {
            fullName: me?.user.fullName,
            email: me?.user.email,
            phone: me?.profile?.phone,
            skills,
            educationHistory: edu,
            projects,
            internships
          }
        })
      });
      await loadResumes();
      setSubTab("resumes");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this resume permanently?")) return;
    await apiFetch(`/resumes/${id}`, { method: "DELETE" });
    await loadResumes();
  }

  async function handleRename(id: string, currentTitle: string) {
    const nextTitle = window.prompt("Enter new resume title:", currentTitle);
    if (!nextTitle || nextTitle.trim().length < 2) return;
    await apiFetch(`/resumes/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: nextTitle.trim() })
    });
    await loadResumes();
  }

  async function handleDuplicate(id: string) {
    await apiFetch(`/resumes/${id}/duplicate`, { method: "POST" });
    await loadResumes();
  }

  async function handleSetPrimary(id: string) {
    await apiFetch(`/resumes/${id}/set-primary`, { method: "POST" });
    await loadResumes();
  }

  async function handleExportDocx() {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({ text: me?.user.fullName || "Resume", heading: HeadingLevel.TITLE }),
            new Paragraph({
              children: [
                new TextRun(`${me?.user.email || ""} | ${(me?.profile?.phone as string | undefined) || ""}`)
              ]
            }),
            new Paragraph({ text: "Skills", heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: skills.join(", ") || "Not specified" }),
            new Paragraph({ text: "Education", heading: HeadingLevel.HEADING_1 }),
            new Paragraph({ text: (cfg.collegeName as string | undefined) || "Not specified" })
          ]
        }
      ]
    });
    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "resume").replace(/[^a-z0-9]/gi, "_")}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function runAts() {
    const data = await apiFetch<{ score: number; formula: string; suggestions: string[] }>(
      "/resumes/ats-analyze",
      {
        method: "POST",
        body: JSON.stringify({
          fullName: me?.user.fullName,
          email: me?.user.email,
          phone: me?.profile?.phone ?? undefined,
          summary: (cfg.summary as string | undefined) ?? undefined,
          skills,
          educationCount: edu.length,
          projectsCount: projects.length,
          experienceCount: internships.length
        })
      }
    );
    setAtsResult(data);
  }

  async function runJdMatch() {
    if (jdText.trim().length < 20) return;
    const data = await apiFetch<{
      matchingSkills: string[];
      missingSkills: string[];
      keywordCoveragePercent: number;
    }>("/resumes/jd-match", {
      method: "POST",
      body: JSON.stringify({
        jobDescription: jdText,
        resumeSkills: skills
      })
    });
    setJdResult(data);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "resumes", label: "My Resumes" },
          { id: "import", label: "Import (PDF / LinkedIn)" },
          { id: "builder", label: "Resume Builder (5 Templates)" },
          { id: "ats", label: "ATS Compatibility" },
          { id: "jd", label: "Job Description Match" }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as typeof subTab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              subTab === t.id
                ? "bg-[#1E40AF] text-white"
                : "border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "import" && (
        <div className="space-y-4">
          {importMsg && (
            <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs font-medium text-teal-900">
              {importMsg}
            </div>
          )}
          <StudentMethodSelector
            onSelectManual={() => setSubTab("builder")}
            onResumeExtracted={async (data: ExtractedResumeData) => {
              await apiFetch("/auth/onboarding/student", {
                method: "POST",
                body: JSON.stringify({
                  completed: true,
                  technicalSkills: data.extracted.technicalSkills,
                  softSkills: data.extracted.softSkills,
                  linkedinUrl: data.extracted.linkedinUrl,
                  githubUrl: data.extracted.githubUrl,
                  projects: data.extracted.projects,
                  internships: data.extracted.internships,
                  certifications: data.extracted.certifications,
                  achievements: data.extracted.achievements,
                  languages: data.extracted.languages
                })
              });
              await refreshMe();
              setImportMsg(`Imported "${data.fileName}" (${data.parseTimeMs}ms) into your profile.`);
              setSubTab("builder");
            }}
          />
        </div>
      )}

      {subTab === "resumes" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">My Resumes</h2>
            <button
              type="button"
              onClick={() => setSubTab("builder")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Create New Resume
            </button>
          </div>
          {loading ? (
            <p className="mt-4 text-xs text-slate-500">Loading resumes...</p>
          ) : resumes.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No saved resumes yet. Click &ldquo;Create New Resume&rdquo; to build one from your profile.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {resumes.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-[#1E40AF]" />
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</p>
                      <p className="text-[11px] text-slate-500">
                        Template: {r.template_id} {r.is_primary ? "• Primary" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" title="Set Primary" onClick={() => void handleSetPrimary(r.id)} className={r.is_primary ? "text-amber-500" : "text-slate-400 hover:text-amber-500"}>
                      <Star className="h-4 w-4" />
                    </button>
                    <button type="button" title="Rename" onClick={() => void handleRename(r.id, r.title)} className="text-slate-400 hover:text-[#1E40AF]">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button type="button" title="Duplicate" onClick={() => void handleDuplicate(r.id)} className="text-slate-400 hover:text-[#0D9488]">
                      <Copy className="h-4 w-4" />
                    </button>
                    <button type="button" title="Delete" onClick={() => void handleDelete(r.id)} className="text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {subTab === "builder" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
            <h3 className="text-base font-bold">Builder Settings</h3>
            <div>
              <label className="mb-1 block text-xs font-medium">Resume Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Template</label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleSaveResume()}
                className="flex-1 rounded-xl bg-[#1E40AF] py-2 text-xs font-semibold text-white"
              >
                Save Resume
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => void handleExportDocx()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-3 py-2 text-xs font-semibold text-[#0D9488]"
              >
                <Download className="h-3.5 w-3.5" />
                DOCX
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-950 lg:col-span-7">
            <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{me?.user.fullName}</h2>
              <p className="text-xs text-slate-500">
                {me?.user.email} • {(me?.profile?.phone as string | undefined) || ""}
              </p>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <h4 className="font-bold uppercase tracking-wider text-[#1E40AF]">Skills</h4>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{skills.join(", ") || "Add skills in My Profile"}</p>
              </div>
              <div>
                <h4 className="font-bold uppercase tracking-wider text-[#1E40AF]">Education</h4>
                <p className="mt-1 text-slate-700 dark:text-slate-300">
                  {(cfg.collegeName as string | undefined) || "Add education in My Profile"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === "ats" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Sparkles className="h-5 w-5 text-[#1E40AF]" />
              ATS Compatibility Analysis
            </h2>
            <button
              type="button"
              onClick={() => void runAts()}
              className="rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white"
            >
              Run Analysis
            </button>
          </div>
          {atsResult && (
            <div className="mt-4 space-y-3">
              <p className="text-2xl font-bold text-[#0D9488]">{atsResult.score} / 100</p>
              <p className="text-xs text-slate-500">Formula: {atsResult.formula}</p>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700 dark:text-slate-300">
                {atsResult.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {subTab === "jd" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Target className="h-5 w-5 text-[#0D9488]" />
            Job Description Matching
          </h2>
          <textarea
            rows={4}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste a job description (min 20 characters)..."
            className="mt-3 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="button"
            onClick={() => void runJdMatch()}
            className="mt-3 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white"
          >
            Compare with My Profile
          </button>
          {jdResult && (
            <div className="mt-4 space-y-2 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-[#0D9488]">
                <CheckCircle2 className="h-4 w-4" />
                Keyword Coverage: {jdResult.keywordCoveragePercent}%
              </p>
              <p><strong>Matching:</strong> {jdResult.matchingSkills.join(", ") || "None"}</p>
              <p><strong>Missing:</strong> {jdResult.missingSkills.join(", ") || "None"}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
