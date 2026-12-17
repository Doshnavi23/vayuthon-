import { usePortalTab } from "../../hooks/usePortalTab";
import { DocumentVault, type VaultDocument } from "./DocumentVault";
import { StudentSettings, type StudentSettingsState } from "./StudentSettings";
import { ProfilePhotoUploader } from "../../components/ui/ProfilePhotoUploader";
import { BrandLogo } from "../../components/ui/BrandLogo";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Award,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Plus,
  Save,
  Settings,
  Target,
  Trash2,
  User
} from "lucide-react";
import { DEMO_OPPORTUNITIES } from "../../data/demoOpportunities";
import { useAuth } from "../../context/AuthContext";
import { CareerDigitalTwin } from "./CareerDigitalTwin";
import { FloatingAiAssistant } from "./FloatingAiAssistant";
import { JobSafetyCenter } from "./JobSafetyCenter";
import { LearningRoadmap, StudentExtraModules } from "./StudentModules";
import { ResumeCenter } from "./ResumeCenter";

type StudentTab =
  | "dashboard"
  | "profile"
  | "resume"
  | "twin"
  | "roadmap"
  | "interview"
  | "passport"
  | "vault"
  | "mentorship"
  | "safety"
  | "goals"
  | "opportunities"
  | "settings";

interface EduEntry {
  level: string;
  institution: string;
  branch: string;
  year: string;
  score: string;
}

interface ProjectEntry {
  title: string;
  description: string;
  githubUrl?: string;
}

interface InternshipEntry {
  role: string;
  organization: string;
  duration: string;
}

interface CertEntry {
  name: string;
  issuer: string;
  url?: string;
}

export function StudentPortal() {
  const { me, apiFetch, refreshMe, signOut } = useAuth();
  const [activeTab, setActiveTab] = usePortalTab<StudentTab>("dashboard");

  const cfg = (me?.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
  const [fullName, setFullName] = useState(me?.user.fullName ?? "");
  const [headline, setHeadline] = useState((cfg.headline as string | undefined) ?? "");
  const [summary, setSummary] = useState((cfg.summary as string | undefined) ?? "");
  const [phone, setPhone] = useState((me?.profile?.phone as string | undefined) ?? "");
  const [city, setCity] = useState((cfg.city as string | undefined) ?? "");
  const [languagesText, setLanguagesText] = useState(
    Array.isArray(cfg.languages) ? (cfg.languages as string[]).join(", ") : ""
  );
  const [skillsText, setSkillsText] = useState(
    Array.isArray(cfg.technicalSkills) ? (cfg.technicalSkills as string[]).join(", ") : ""
  );
  const [softSkillsText, setSoftSkillsText] = useState(
    Array.isArray(cfg.softSkills) ? (cfg.softSkills as string[]).join(", ") : ""
  );
  const [linkedinUrl, setLinkedinUrl] = useState((cfg.linkedinUrl as string | undefined) ?? "");
  const [githubUrl, setGithubUrl] = useState((cfg.githubUrl as string | undefined) ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState((cfg.portfolioUrl as string | undefined) ?? "");

  const [educationHistory, setEducationHistory] = useState<EduEntry[]>(
    Array.isArray(cfg.educationHistory) ? (cfg.educationHistory as EduEntry[]) : []
  );
  const [projects, setProjects] = useState<ProjectEntry[]>(
    Array.isArray(cfg.projects) ? (cfg.projects as ProjectEntry[]) : []
  );
  const [internships, setInternships] = useState<InternshipEntry[]>(
    Array.isArray(cfg.internships) ? (cfg.internships as InternshipEntry[]) : []
  );
  const [certifications, setCertifications] = useState<CertEntry[]>(
    Array.isArray(cfg.certifications) ? (cfg.certifications as CertEntry[]) : []
  );
  const [achievements, setAchievements] = useState<string[]>(
    Array.isArray(cfg.achievements) ? (cfg.achievements as string[]) : []
  );

  const [newEdu, setNewEdu] = useState<EduEntry>({ level: "B.Tech", institution: "", branch: "", year: "", score: "" });
  const [newProj, setNewProj] = useState<ProjectEntry>({ title: "", description: "", githubUrl: "" });
  const [newIntern, setNewIntern] = useState<InternshipEntry>({ role: "", organization: "", duration: "" });
  const [newCert, setNewCert] = useState<CertEntry>({ name: "", issuer: "", url: "" });
  const [newAch, setNewAch] = useState("");

  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);

  const [liveOpps, setLiveOpps] = useState<Array<{ id: string; title: string; category: string; description: string }>>([]);
  const [myApps, setMyApps] = useState<Array<{ id: string; status: string; opportunities?: { title?: string; category?: string } }>>([]);
  const [notifications, setNotifications] = useState<Array<{ id: string; title?: string; message?: string; is_read?: boolean }>>([]);

  useEffect(() => {
    apiFetch<{ opportunities: Array<{ id: string; title: string; category: string; description: string }> }>("/workflows/opportunities")
      .then((d) => setLiveOpps(d.opportunities))
      .catch(() => {});
    apiFetch<{ applications: Array<{ id: string; status: string; opportunities?: { title?: string; category?: string } }> }>("/workflows/applications/mine")
      .then((d) => setMyApps(d.applications))
      .catch(() => {});
    apiFetch<{ notifications: Array<{ id: string; title?: string; message?: string; is_read?: boolean }> }>("/workflows/notifications")
      .then((d) => setNotifications(d.notifications))
      .catch(() => {});
  }, [apiFetch]);

  const completionPercent = useMemo(() => {
    if (!me?.profile) return 0;
    const checks = [
      Boolean(me.user.fullName),
      Boolean(me.user.email),
      Boolean(me.profile.phone),
      Boolean(me.profile.state_code),
      Boolean(me.studentProfile?.degree),
      Boolean(me.studentProfile?.department),
      Array.isArray(me.studentProfile?.career_interests) &&
        (me.studentProfile.career_interests as string[]).length > 0,
      Array.isArray(cfg.technicalSkills) && (cfg.technicalSkills as string[]).length > 0,
      Boolean(cfg.headline),
      projects.length > 0
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [me, cfg.technicalSkills, cfg.headline, projects.length]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    setSaveErr(null);
    try {
      await apiFetch("/auth/onboarding/student", {
        method: "POST",
        body: JSON.stringify({
          completed: true,
          fullName: fullName.trim(),
          headline: headline.trim() || null,
          summary: summary.trim() || null,
          phone: phone.trim() || null,
          city: city.trim() || null,
          languages: languagesText.split(",").map((s) => s.trim()).filter(Boolean),
          technicalSkills: skillsText.split(",").map((s) => s.trim()).filter(Boolean),
          softSkills: softSkillsText.split(",").map((s) => s.trim()).filter(Boolean),
          linkedinUrl: linkedinUrl.trim() || null,
          githubUrl: githubUrl.trim() || null,
          portfolioUrl: portfolioUrl.trim() || null,
          educationHistory,
          projects,
          internships,
          certifications,
          achievements
        })
      });
      await refreshMe();
      setSaveMsg("All profile sections saved to Supabase.");
    } catch (err) {
      setSaveErr(err instanceof Error ? err.message : "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  if (!me) return null;

  const navItems: Array<{ id: StudentTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "profile", label: "My Profile", icon: User },
    { id: "resume", label: "Resume Center", icon: FileText },
    { id: "twin", label: "Career Digital Twin", icon: Target },
    { id: "roadmap", label: "Learning Roadmap", icon: Compass },
    { id: "interview", label: "AI Mock Interview", icon: Briefcase },
    { id: "passport", label: "Skill Passport", icon: Award },
    { id: "vault", label: "Document Vault", icon: FileText },
    { id: "safety", label: "Job Safety Center", icon: CheckCircle2 },
    { id: "mentorship", label: "Mentorship", icon: User },
    { id: "settings", label: "Settings", icon: Settings }
  ];

  const targetRoles = (me.studentProfile?.target_roles as string[] | undefined) ?? [];
  const careerInterests = (me.studentProfile?.career_interests as string[] | undefined) ?? [];

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Sidebar */}
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Student Portal</p>
          <h2 className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">
            {me.user.fullName}
          </h2>
          <p className="truncate text-xs text-slate-500">{me.user.email}</p>
        </div>

        <nav className="mt-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? "bg-[#1E40AF] text-white"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-6 flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-800 dark:hover:bg-rose-950/30"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <section className="space-y-6 lg:col-span-9">
        {activeTab === "dashboard" && (
          <>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Welcome back, {me.user.fullName}
                  </h1>
                  <p className="mt-1 text-xs text-slate-500">
                    Target Role: {targetRoles[0] || "Not set"} •{" "}
                    {(me.studentProfile?.degree as string | undefined) || "Student"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Email Verified • {completionPercent}% Complete
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("profile")}
                    className="rounded-xl bg-[#1E40AF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Edit Profile
                  </button>
                </div>
              </div>
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#1E40AF] transition-all"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <GraduationCap className="h-5 w-5 text-[#1E40AF]" />
                <h3 className="mt-3 text-sm font-bold">Education</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {(cfg.collegeName as string | undefined) || "College not set"}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {(me.studentProfile?.department as string | undefined) || ""}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <Target className="h-5 w-5 text-[#0D9488]" />
                <h3 className="mt-3 text-sm font-bold">Career Goals</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {careerInterests.length > 0 ? careerInterests.join(", ") : "No goals selected"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <Briefcase className="h-5 w-5 text-[#1E40AF]" />
                <h3 className="mt-3 text-sm font-bold">Applications</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  0 submitted applications yet.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recommended Opportunities (Demo Listings)
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {DEMO_OPPORTUNITIES.slice(0, 2).map((op) => (
                  <div key={op.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">{op.title}</span>
                      <Bookmark className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{op.organization} • {op.location}</p>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === "profile" && (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            {/* Profile Header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <ProfilePhotoUploader
                  currentPhotoUrl={(cfg.avatarUrl as string | undefined) ?? null}
                  fullName={fullName || me.user.fullName}
                  onSave={async (dataUrl) => {
                    await apiFetch("/student/profile", {
                      method: "PUT",
                      body: JSON.stringify({
                        portfolioConfig: { ...cfg, avatarUrl: dataUrl }
                      })
                    });
                    await refreshMe();
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">{fullName || me.user.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    {headline || "Add a professional headline"} • {(cfg.collegeName as string | undefined) || "Student"}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E40AF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save All Changes"}
                </button>
              </div>
              {saveMsg && <p className="mt-3 text-xs font-semibold text-[#0D9488]">{saveMsg}</p>}
              {saveErr && <p className="mt-3 text-xs font-semibold text-rose-600">{saveErr}</p>}
            </div>

            {/* Personal & Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Personal Information &amp; Summary</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium">Full Name</label>
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Professional Headline</label>
                  <input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="e.g. Final Year CSE (Data Science) Student" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Mobile Number</label>
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">City</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Languages</label>
                  <input value={languagesText} onChange={(e) => setLanguagesText(e.target.value)} placeholder="English, Hindi, Telugu" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Professional Summary</label>
                  <textarea rows={3} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
              </div>
            </div>

            {/* Skills & Links */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Skills &amp; Links</h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Technical Skills</label>
                  <input value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Soft Skills</label>
                  <input value={softSkillsText} onChange={(e) => setSoftSkillsText(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">LinkedIn URL</label>
                  <input value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">GitHub URL</label>
                  <input value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Portfolio URL</label>
                  <input value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </div>
              </div>
            </div>

            {/* Education History */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Education History</h3>
              <ul className="mt-3 space-y-2">
                {educationHistory.map((ed, idx) => (
                  <li key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-bold">{ed.level} — {ed.institution}</p>
                      <p className="text-slate-500">{ed.branch} • {ed.year} • {ed.score}</p>
                    </div>
                    <button type="button" onClick={() => setEducationHistory((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-5">
                <input placeholder="Level (SSC/Diploma/B.Tech)" value={newEdu.level} onChange={(e) => setNewEdu({ ...newEdu, level: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                <input placeholder="Institution" value={newEdu.institution} onChange={(e) => setNewEdu({ ...newEdu, institution: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                <input placeholder="Branch" value={newEdu.branch} onChange={(e) => setNewEdu({ ...newEdu, branch: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                <input placeholder="Year" value={newEdu.year} onChange={(e) => setNewEdu({ ...newEdu, year: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newEdu.institution.trim()) return;
                    setEducationHistory((prev) => [...prev, newEdu]);
                    setNewEdu({ level: "B.Tech", institution: "", branch: "", year: "", score: "" });
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Projects */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Projects</h3>
              <ul className="mt-3 space-y-2">
                {projects.map((p, idx) => (
                  <li key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-bold">{p.title}</p>
                      <p className="text-slate-500">{p.description}</p>
                    </div>
                    <button type="button" onClick={() => setProjects((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input placeholder="Project Title" value={newProj.title} onChange={(e) => setNewProj({ ...newProj, title: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                <input placeholder="Description" value={newProj.description} onChange={(e) => setNewProj({ ...newProj, description: e.target.value })} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                <button
                  type="button"
                  onClick={() => {
                    if (!newProj.title.trim()) return;
                    setProjects((prev) => [...prev, newProj]);
                    setNewProj({ title: "", description: "", githubUrl: "" });
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Project
                </button>
              </div>
            </div>

            {/* Internships, Certifications & Achievements */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Internships &amp; Experience</h3>
                <ul className="mt-3 space-y-2">
                  {internships.map((x, idx) => (
                    <li key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800">
                      <span><strong>{x.role}</strong> — {x.organization}</span>
                      <button type="button" onClick={() => setInternships((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex gap-2">
                  <input placeholder="Role" value={newIntern.role} onChange={(e) => setNewIntern({ ...newIntern, role: e.target.value })} className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                  <input placeholder="Company" value={newIntern.organization} onChange={(e) => setNewIntern({ ...newIntern, organization: e.target.value })} className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                  <button type="button" onClick={() => { if (!newIntern.role.trim()) return; setInternships((p) => [...p, newIntern]); setNewIntern({ role: "", organization: "", duration: "" }); }} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">+</button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
                  <Award className="h-4 w-4 text-[#0D9488]" />
                  Certifications &amp; Achievements
                </h3>
                <ul className="mt-3 space-y-2">
                  {certifications.map((c, idx) => (
                    <li key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800">
                      <span>{c.name}</span>
                      <button type="button" onClick={() => setCertifications((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                  {achievements.map((a, idx) => (
                    <li key={idx} className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800">
                      <span>{a}</span>
                      <button type="button" onClick={() => setAchievements((prev) => prev.filter((_, i) => i !== idx))} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex gap-2">
                  <input placeholder="Certification name" value={newCert.name} onChange={(e) => setNewCert({ ...newCert, name: e.target.value })} className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                  <button type="button" onClick={() => { if (!newCert.name.trim()) return; setCertifications((p) => [...p, newCert]); setNewCert({ name: "", issuer: "", url: "" }); }} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">+ Cert</button>
                  <input placeholder="Achievement" value={newAch} onChange={(e) => setNewAch(e.target.value)} className="w-1/2 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950" />
                  <button type="button" onClick={() => { if (!newAch.trim()) return; setAchievements((p) => [...p, newAch]); setNewAch(""); }} className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">+ Ach</button>
                </div>
              </div>
            </div>
          </form>
        )}

        {activeTab === "resume" && <ResumeCenter />}
        {activeTab === "twin" && <CareerDigitalTwin />}
        {activeTab === "roadmap" && <LearningRoadmap />}
        {activeTab === "interview" && <StudentExtraModules section="interview" />}
        {activeTab === "passport" && <StudentExtraModules section="passport" />}
        {activeTab === "vault" && (
          <DocumentVault
            documents={Array.isArray(cfg.documentVault) ? (cfg.documentVault as VaultDocument[]) : []}
            onSaveDocuments={async (nextDocs) => {
              await apiFetch("/student/profile", {
                method: "PUT",
                body: JSON.stringify({ portfolioConfig: { ...cfg, documentVault: nextDocs } })
              });
              await refreshMe();
            }}
          />
        )}
        {activeTab === "safety" && <JobSafetyCenter />}
        {activeTab === "mentorship" && <StudentExtraModules section="mentorship" />}

        {activeTab === "opportunities" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Published Opportunities ({liveOpps.length})
              </h2>
              {liveOpps.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No live opportunities published yet.</p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {liveOpps.map((op) => (
                    <li key={op.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{op.title} ({op.category})</p>
                        <p className="text-slate-500">{op.description.slice(0, 120)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (op.category === "hackathon" || op.category === "business_competition") {
                            await apiFetch("/workflows/hackathons/register", {
                              method: "POST",
                              body: JSON.stringify({ opportunityId: op.id, teamName: `${me.user.fullName} Team` })
                            });
                          } else {
                            await apiFetch(`/workflows/opportunities/${op.id}/apply`, { method: "POST", body: JSON.stringify({}) });
                          }
                          const d = await apiFetch<{ applications: typeof myApps }>("/workflows/applications/mine");
                          setMyApps(d.applications);
                        }}
                        className="rounded-lg bg-[#1E40AF] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        {op.category === "hackathon" ? "Register Team" : "Apply Now"}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                My Applications ({myApps.length})
              </h2>
              {myApps.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No applications submitted yet.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {myApps.map((app) => (
                    <li key={app.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                      <span className="font-semibold">{app.opportunities?.title || "Opportunity"}</span>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-semibold capitalize text-[#1E40AF]">
                        {app.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <StudentSettings
            initialSettings={
              (cfg.settings as StudentSettingsState | undefined) ?? {
                language: "English",
                profileVisibility: "public_recruiters",
                allowResumeAccess: true,
                emailNotifications: true
              }
            }
            onSaveSettings={async (nextSettings) => {
              await apiFetch("/student/profile", {
                method: "PUT",
                body: JSON.stringify({ portfolioConfig: { ...cfg, settings: nextSettings } })
              });
              await refreshMe();
            }}
          />
        )}

        {activeTab === "goals" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold capitalize text-slate-900 dark:text-white">{activeTab}</h2>
            <p className="text-xs text-slate-500">Notifications ({notifications.length})</p>
          </div>
        )}
      </section>
      <FloatingAiAssistant />
    </div>
  );
}
