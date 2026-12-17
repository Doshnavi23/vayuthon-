import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Plus,
  Printer,
  Search,
  Users
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../context/AuthContext";

type RecruiterTab =
  | "dashboard"
  | "company"
  | "jobs"
  | "applicants"
  | "interviews"
  | "offers"
  | "analytics";

interface ApplicantRow {
  id: string;
  opportunity_id: string;
  student_id: string;
  status: string;
  submitted_at: string;
  profiles?: { full_name?: string; email?: string };
}

interface OpportunityRow {
  id: string;
  title: string;
  category: string;
  description: string;
  is_remote: boolean;
}

import { usePortalTab } from "../../hooks/usePortalTab";
import { downloadCsv } from "../../utils/exportCsv";
import { BrandLogo } from "../../components/ui/BrandLogo";

export function RecruiterPortal() {
  const { me, apiFetch, signOut } = useAuth();
  const [activeTab, setActiveTab] = usePortalTab<RecruiterTab>("dashboard");
  const [jobs, setJobs] = useState<OpportunityRow[]>([]);
  const [applicants, setApplicants] = useState<ApplicantRow[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Job form
  const [jobTitle, setJobTitle] = useState("");
  const [jobCategory, setJobCategory] = useState<"job" | "internship">("job");
  const [jobDesc, setJobDesc] = useState("");
  const [jobMsg, setJobMsg] = useState<string | null>(null);

  // Company profile
  const [companyName, setCompanyName] = useState("Your Organization");
  const [industry, setIndustry] = useState("Technology & Software");
  const [website, setWebsite] = useState("https://");
  const [companySize, setCompanySize] = useState("51-200");

  // Interview & Offer state
  const [interviewCandidate, setInterviewCandidate] = useState("");
  const [interviewDate, setInterviewDate] = useState("");
  const [meetingLink, setMeetingLink] = useState("");
  const [offerRole, setOfferRole] = useState("");
  const [offerCtc, setOfferCtc] = useState("");
  const [joiningDate, setJoiningDate] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [oppsRes, appsRes] = await Promise.all([
        apiFetch<{ opportunities: OpportunityRow[] }>("/workflows/opportunities"),
        apiFetch<{ applicants: ApplicantRow[] }>("/workflows/recruiter/applicants")
      ]);
      setJobs(oppsRes.opportunities);
      setApplicants(appsRes.applicants);
    } catch {
      // ignore if empty
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const counts = useMemo(() => {
    const c = { submitted: 0, shortlisted: 0, interview: 0, offered: 0, rejected: 0 };
    for (const a of applicants) {
      if (a.status in c) c[a.status as keyof typeof c]++;
    }
    return c;
  }, [applicants]);

  const filteredApplicants = useMemo(() => {
    return applicants.filter((a) => {
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (searchQ.trim()) {
        const q = searchQ.toLowerCase();
        const hay = `${a.profiles?.full_name ?? ""} ${a.profiles?.email ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applicants, statusFilter, searchQ]);

  async function handlePublishJob(e: FormEvent) {
    e.preventDefault();
    if (jobTitle.trim().length < 3 || jobDesc.trim().length < 10) return;
    setJobMsg(null);
    await apiFetch("/workflows/opportunities", {
      method: "POST",
      body: JSON.stringify({
        title: jobTitle.trim(),
        description: jobDesc.trim(),
        category: jobCategory,
        isRemote: true
      })
    });
    setJobTitle("");
    setJobDesc("");
    setJobMsg("Opportunity published to Supabase.");
    await loadData();
  }

  async function updateApplicantStatus(id: string, status: string) {
    await apiFetch(`/workflows/applications/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });
    setApplicants((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
  }

  if (!me) return null;

  const nav: Array<{ id: RecruiterTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "company", label: "Company Profile", icon: Building2 },
    { id: "jobs", label: "Job Management", icon: Briefcase },
    { id: "applicants", label: "Applicants & Matching", icon: Users },
    { id: "interviews", label: "Interviews", icon: Calendar },
    { id: "offers", label: "Offers", icon: FileText },
    { id: "analytics", label: "Analytics", icon: BarChart3 }
  ];

  const funnelData = [
    { stage: "Applied", count: applicants.length },
    { stage: "Shortlisted", count: counts.shortlisted },
    { stage: "Interview", count: counts.interview },
    { stage: "Offered", count: counts.offered }
  ];

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Recruiter Portal</p>
          <h2 className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">{me.user.fullName}</h2>
          <p className="truncate text-xs text-slate-500">{me.user.email}</p>
        </div>
        <nav className="mt-4 space-y-1">
          {nav.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  activeTab === item.id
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
          className="mt-6 flex w-full items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-rose-600 dark:border-slate-800"
        >
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </aside>

      <section className="space-y-6 lg:col-span-9">
        {activeTab === "dashboard" && (
          <>
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => downloadCsv("recruiter-jobs.csv", jobs.map((j) => ({ id: j.id, title: j.title, category: j.category })))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Export Jobs CSV
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Active Jobs</p>
                <p className="mt-1 text-2xl font-bold">{jobs.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Total Applicants</p>
                <p className="mt-1 text-2xl font-bold">{applicants.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Shortlisted</p>
                <p className="mt-1 text-2xl font-bold text-[#1E40AF]">{counts.shortlisted}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Offers</p>
                <p className="mt-1 text-2xl font-bold text-[#0D9488]">{counts.offered}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold">Recruitment Funnel</h3>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelData}>
                    <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#1E40AF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {activeTab === "company" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Company Profile</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Company Name" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Industry" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="Website" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input value={companySize} onChange={(e) => setCompanySize(e.target.value)} placeholder="Company Size" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
          </div>
        )}

        {activeTab === "jobs" && (
          <form onSubmit={handlePublishJob} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Publish Job / Internship</h2>
            {jobMsg && <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]"><CheckCircle2 className="h-4 w-4" />{jobMsg}</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input required value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Role Title" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <select value={jobCategory} onChange={(e) => setJobCategory(e.target.value as "job" | "internship")} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="job">Job</option>
                <option value="internship">Internship</option>
              </select>
            </div>
            <textarea required rows={3} value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} placeholder="Description & required skills..." className="w-full rounded-xl border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Publish
            </button>
          </form>
        )}

        {activeTab === "applicants" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Applicants ({filteredApplicants.length})</h2>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search candidate..." className="rounded-xl border border-slate-300 py-1.5 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <option value="all">All Statuses</option>
                  <option value="submitted">Submitted</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interview">Interview</option>
                  <option value="offered">Offered</option>
                </select>
              </div>
            </div>
            <ul className="space-y-2">
              {filteredApplicants.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="font-bold">{a.profiles?.full_name || "Student"}</p>
                    <p className="text-slate-500">{a.profiles?.email || ""} • Status: {a.status}</p>
                  </div>
                  <div className="flex gap-1.5">
                    {["shortlisted", "interview", "offered", "rejected"].map((st) => (
                      <button key={st} type="button" onClick={() => void updateApplicantStatus(a.id, st)} className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold capitalize dark:border-slate-700">
                        {st}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {activeTab === "interviews" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Interview Scheduling</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input value={interviewCandidate} onChange={(e) => setInterviewCandidate(e.target.value)} placeholder="Candidate Name" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input type="datetime-local" value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} placeholder="Meeting Link" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
          </div>
        )}

        {activeTab === "offers" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Offer Letter Generator</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input value={offerRole} onChange={(e) => setOfferRole(e.target.value)} placeholder="Role" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input value={offerCtc} onChange={(e) => setOfferCtc(e.target.value)} placeholder="Compensation (LPA)" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
              <Printer className="h-3.5 w-3.5" /> Print / Save Offer PDF
            </button>
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Hiring Analytics</h2>
            <button
              type="button"
              onClick={() => {
                const csv = `stage,count\n${funnelData.map((d) => `${d.stage},${d.count}`).join("\n")}\n`;
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "recruitment_analytics.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-4 py-2 text-xs font-semibold text-[#0D9488]"
            >
              <Download className="h-3.5 w-3.5" /> Export Funnel CSV
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
