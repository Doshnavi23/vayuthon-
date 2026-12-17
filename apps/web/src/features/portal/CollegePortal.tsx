import { useState, type FormEvent } from "react";
import {
  BarChart3,
  BookOpen,
  Building2,
  CheckCircle2,
  Download,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Plus,
  Printer,
  Users
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../context/AuthContext";

type CollegeTab = "dashboard" | "institution" | "students" | "drives" | "training" | "analytics";

import { usePortalTab } from "../../hooks/usePortalTab";
import { downloadCsv } from "../../utils/exportCsv";
import { BrandLogo } from "../../components/ui/BrandLogo";

export function CollegePortal() {
  const { me, apiFetch, signOut } = useAuth();
  const [activeTab, setActiveTab] = usePortalTab<CollegeTab>("dashboard");

  const [driveTitle, setDriveTitle] = useState("");
  const [driveDesc, setDriveDesc] = useState("");
  const [minCgpa, setMinCgpa] = useState("7.0");
  const [driveMsg, setDriveMsg] = useState<string | null>(null);
  const [deptFilter, setDeptFilter] = useState("all");

  if (!me) return null;

  const nav: Array<{ id: CollegeTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "institution", label: "Institution Profile", icon: Building2 },
    { id: "students", label: "Student Directory", icon: Users },
    { id: "drives", label: "Placement Drives", icon: GraduationCap },
    { id: "training", label: "Training & Skill Gaps", icon: BookOpen },
    { id: "analytics", label: "Reports & Analytics", icon: BarChart3 }
  ];

  const deptData = [
    { dept: "CSE", eligible: 0 },
    { dept: "ECE", eligible: 0 },
    { dept: "EEE", eligible: 0 },
    { dept: "MECH", eligible: 0 }
  ];

  async function handleCreateDrive(e: FormEvent) {
    e.preventDefault();
    if (driveTitle.trim().length < 3 || driveDesc.trim().length < 10) return;
    setDriveMsg(null);
    await apiFetch("/workflows/opportunities", {
      method: "POST",
      body: JSON.stringify({
        title: `${driveTitle.trim()} (Min CGPA: ${minCgpa})`,
        description: driveDesc.trim(),
        category: "job",
        isRemote: false
      })
    });
    setDriveTitle("");
    setDriveDesc("");
    setDriveMsg("Campus placement drive published.");
  }

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">College / TPO Portal</p>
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
                onClick={() => downloadCsv("college-placement-summary.csv", [{ metric: "Registered Students", count: 0 }, { metric: "Active Drives", count: 0 }])}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Export Placement CSV
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Registered Students</p>
                <p className="mt-1 text-2xl font-bold">0</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Placement Eligible</p>
                <p className="mt-1 text-2xl font-bold text-[#1E40AF]">0</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Active Drives</p>
                <p className="mt-1 text-2xl font-bold text-[#0D9488]">0</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Placed Students</p>
                <p className="mt-1 text-2xl font-bold">0</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold">Department-Wise Eligibility Overview</h3>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptData}>
                    <XAxis dataKey="dept" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="eligible" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {activeTab === "institution" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Institution Profile</h2>
            <p className="mt-2 text-xs text-slate-500">
              Verification Status: <span className="font-semibold capitalize">{me.user.verificationStatus}</span>
            </p>
          </div>
        )}

        {activeTab === "students" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Student Directory</h2>
              <select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950">
                <option value="all">All Departments</option>
                <option value="CSE">CSE</option>
                <option value="ECE">ECE</option>
              </select>
            </div>
            <p className="text-xs text-slate-500">No verified institutional students linked yet.</p>
          </div>
        )}

        {activeTab === "drives" && (
          <form onSubmit={handleCreateDrive} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Create Placement Drive</h2>
            {driveMsg && <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]"><CheckCircle2 className="h-4 w-4" />{driveMsg}</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input required value={driveTitle} onChange={(e) => setDriveTitle(e.target.value)} placeholder="Drive Title (e.g. Campus Hiring 2027)" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input type="number" step="0.1" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} placeholder="Min CGPA" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <textarea required rows={3} value={driveDesc} onChange={(e) => setDriveDesc(e.target.value)} placeholder="Eligibility criteria, branches, and job description..." className="w-full rounded-xl border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Publish Drive
            </button>
          </form>
        )}

        {activeTab === "training" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Training &amp; Skill Gap Analysis</h2>
            <p className="mt-2 text-xs text-slate-500">Department-level skill gap insights appear as students link to your institution.</p>
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Placement Reports</h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const csv = `department,eligible\n${deptData.map((d) => `${d.dept},${d.eligible}`).join("\n")}\n`;
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "college_placement_report.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-4 py-2 text-xs font-semibold text-[#0D9488]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
                <Printer className="h-3.5 w-3.5" /> Print / PDF
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
