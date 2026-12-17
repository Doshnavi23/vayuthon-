import { useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Clock, LogOut, Save, ShieldCheck, User } from "lucide-react";
import type { UserRole } from "@yuva-bharath/shared";
import { useAuth } from "../../context/AuthContext";
import { RoleWorkspacePanel } from "./RoleWorkspaces";

const ROLE_MODULES: Record<UserRole, string[]> = {
  student: ["Profile", "Resume", "Career Goals", "Skills", "Opportunities", "Applications", "Learning"],
  recruiter: ["Organization Profile", "Job Postings", "Internships", "Applicants", "Shortlists"],
  organizer: ["Events", "Hackathons", "Registrations", "Teams", "Submissions"],
  college: ["Student Management", "Skills", "Achievements", "Placement Overview"],
  mentor: ["Expertise", "Mentorship Requests", "Sessions", "Student Progress"],
  government: ["Authorized Jurisdiction", "Regional Skill Gaps", "Training Program Overview"],
  admin: ["User Management", "Verification Requests", "Moderation", "Platform Administration"]
};

export function PortalEntryPage() {
  const { me, authState, apiFetch, refreshMe, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<string>("Overview");
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(me?.user.fullName ?? "");
  const [phone, setPhone] = useState((me?.profile?.phone as string | undefined) ?? "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const completionPercent = useMemo(() => {
    if (!me?.profile) return 0;
    const checks = [
      Boolean(me.user.fullName),
      Boolean(me.user.email),
      Boolean(me.profile.phone),
      Boolean(me.profile.state_code),
      Boolean(me.profile.preferred_language)
    ];
    if (me.user.role === "student" && me.studentProfile) {
      checks.push(Boolean(me.studentProfile.degree), Boolean(me.studentProfile.department));
    }
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }, [me]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await apiFetch("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim() || null
        })
      });
      await refreshMe();
      setEditing(false);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  if (!me) return null;

  const modules = ROLE_MODULES[me.user.role] ?? [];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
            {me.user.role} Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            Welcome, {me.user.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{me.user.email}</p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              authState === "ACTIVE"
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
            }`}
          >
            {authState === "ACTIVE" ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
            {authState === "ACTIVE" ? "Verified Account" : "Verification Pending"}
          </span>

          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>

      {/* Role-Specific Navigation */}
      <nav aria-label={`${me.user.role} modules`} className="flex flex-wrap gap-2">
        {["Overview", ...modules].map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === tab
                ? "bg-[#1E40AF] text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            }`}
          >
            {tab}
          </button>
        ))}
      </nav>

      {authState === "VERIFICATION_PENDING" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Institutional / Official Verification Under Review</p>
            <p className="mt-0.5 text-xs opacity-90">
              Your account is active, and your verification request is being reviewed. Full
              portal actions unlock once verified.
            </p>
          </div>
        </div>
      )}

      {activeTab === "Overview" ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Profile Completion
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Based on your saved profile fields
            </p>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-[#1E40AF] transition-all"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
            <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
              {completionPercent}% complete
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <User className="h-4 w-4 text-[#1E40AF]" />
                Account Details
              </h2>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="text-xs font-semibold text-[#1E40AF] hover:underline dark:text-teal-400"
              >
                {editing ? "Cancel" : "Edit Profile"}
              </button>
            </div>

            {message && (
              <p className="mt-2 text-xs font-medium text-teal-600 dark:text-teal-400">{message}</p>
            )}

            {editing ? (
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Full Name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Phone</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </form>
            ) : (
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Role</dt>
                  <dd className="font-medium capitalize text-slate-900 dark:text-white">
                    {me.user.role}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Language</dt>
                  <dd className="font-medium uppercase text-slate-900 dark:text-white">
                    {me.user.preferredLanguage}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-medium text-slate-900 dark:text-white">
                    {(me.profile?.phone as string | undefined) || "Not set"}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <RoleWorkspacePanel role={me.user.role} />
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{activeTab}</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              No records yet in <span className="font-medium">{activeTab}</span>.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
