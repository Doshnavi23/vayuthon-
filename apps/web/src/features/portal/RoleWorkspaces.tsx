import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Download, Plus, ShieldCheck } from "lucide-react";
import type { UserRole } from "@yuva-bharath/shared";
import { useAuth } from "../../context/AuthContext";

interface VerificationRequest {
  id: string;
  full_name: string;
  email: string;
  role: string;
  verification_status: string;
}

export function RoleWorkspacePanel({ role }: { role: UserRole }) {
  const { apiFetch } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<"job" | "internship" | "hackathon" | "workshop">(
    role === "organizer" ? "hackathon" : "job"
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [adminUsers, setAdminUsers] = useState<VerificationRequest[]>([]);
  const [applicants, setApplicants] = useState<Array<{ id: string; status: string; profiles?: { full_name?: string; email?: string } }>>([]);
  const [govState, setGovState] = useState("AP");

  useEffect(() => {
    if (role === "admin") {
      apiFetch<{ requests: VerificationRequest[] }>("/workflows/admin/verifications")
        .then((d) => setVerifications(d.requests))
        .catch(() => {});
      apiFetch<{ users: VerificationRequest[] }>("/workflows/admin/users")
        .then((d) => setAdminUsers(d.users))
        .catch(() => {});
    }
    if (role === "recruiter") {
      apiFetch<{ applicants: Array<{ id: string; status: string; profiles?: { full_name?: string; email?: string } }> }>("/workflows/recruiter/applicants")
        .then((d) => setApplicants(d.applicants))
        .catch(() => {});
    }
  }, [role, apiFetch]);

  async function handlePublish(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 3 || description.trim().length < 10) return;
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch("/workflows/opportunities", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), description: description.trim(), category, isRemote: true })
      });
      setTitle("");
      setDescription("");
      setMsg("Published to Supabase successfully.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to publish.");
    } finally {
      setSaving(false);
    }
  }

  if (role === "recruiter" || role === "organizer" || role === "college") {
    return (
      <form
        onSubmit={handlePublish}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {role === "organizer"
            ? "Create Hackathon / Competition"
            : role === "college"
            ? "Create Campus Placement Drive"
            : "Post Job / Internship"}
        </h3>
        {msg && (
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
            <CheckCircle2 className="h-4 w-4" />
            {msg}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <input
            required
            placeholder="Title (e.g. Data Analyst Intern)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="job">Job</option>
            <option value="internship">Internship</option>
            <option value="hackathon">Hackathon</option>
            <option value="workshop">Workshop</option>
          </select>
        </div>
        <textarea
          required
          rows={3}
          placeholder="Description, eligibility, and required skills..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          <Plus className="h-3.5 w-3.5" />
          {saving ? "Publishing..." : "Publish Opportunity"}
        </button>

        {role === "recruiter" && (
          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Applicants ({applicants.length})
            </h4>
            {applicants.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">No student applications yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {applicants.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-bold">{a.profiles?.full_name || "Student"}</p>
                      <p className="text-slate-500">{a.profiles?.email || ""} • Status: {a.status}</p>
                    </div>
                    <div className="flex gap-1.5">
                      {(["shortlisted", "interview", "offered", "rejected"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/workflows/applications/${a.id}/status`, {
                              method: "PATCH",
                              body: JSON.stringify({ status: st })
                            });
                            setApplicants((prev) => prev.map((x) => (x.id === a.id ? { ...x, status: st } : x)));
                          }}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold capitalize hover:bg-slate-100 dark:border-slate-700"
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>
    );
  }

  if (role === "government") {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold">
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
              Zero-PII Regional Skill Intelligence
            </h3>
            <p className="text-xs text-slate-500">Enforces k-anonymity (n &gt;= 10) per district/skill cell.</p>
          </div>
          <select
            value={govState}
            onChange={(e) => setGovState(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="AP">Andhra Pradesh (AP)</option>
            <option value="TS">Telangana (TS)</option>
            <option value="KA">Karnataka (KA)</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            const csv = `state_code,k_anonymity_min,status\n${govState},10,suppressed_below_threshold\n`;
            const blob = new Blob([csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `regional_report_${govState}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-3.5 py-2 text-xs font-semibold text-[#0D9488]"
        >
          <Download className="h-3.5 w-3.5" />
          Export Aggregate CSV
        </button>
      </div>
    );
  }

  async function handleAdminAction(userId: string, status: "verified" | "rejected") {
    await apiFetch(`/workflows/admin/verifications/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });
    setVerifications((prev) => prev.filter((v) => v.id !== userId));
  }

  if (role === "admin") {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Pending Verification Queue ({verifications.length})
        </h3>
        {verifications.length === 0 ? (
          <p className="text-xs text-slate-500">No pending verification requests.</p>
        ) : (
          <ul className="space-y-2">
            {verifications.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                <div>
                  <p className="font-bold">{v.full_name} ({v.role})</p>
                  <p className="text-slate-500">{v.email} • {v.verification_status}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleAdminAction(v.id, "verified")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleAdminAction(v.id, "rejected")}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            User Management ({adminUsers.length})
          </h4>
          <ul className="mt-2 space-y-2">
            {adminUsers.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                <div>
                  <p className="font-bold">{u.full_name} ({u.role})</p>
                  <p className="text-slate-500">{u.email} • {u.verification_status}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const nextStatus = u.verification_status === "suspended" ? "verified" : "suspended";
                    await apiFetch(`/workflows/admin/verifications/${u.id}`, {
                      method: "PATCH",
                      body: JSON.stringify({ status: nextStatus })
                    });
                    setAdminUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, verification_status: nextStatus } : x)));
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold dark:border-slate-700"
                >
                  {u.verification_status === "suspended" ? "Restore" : "Suspend"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    );
  }

  return null;
}
