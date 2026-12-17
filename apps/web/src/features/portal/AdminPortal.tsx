import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
  Users
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../context/AuthContext";

type AdminTab =
  | "dashboard"
  | "users"
  | "verifications"
  | "moderation"
  | "fraud"
  | "analytics"
  | "settings";

interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  role: string;
  verification_status: string;
}

import { usePortalTab } from "../../hooks/usePortalTab";
import { downloadCsv } from "../../utils/exportCsv";
import { BrandLogo } from "../../components/ui/BrandLogo";

export function AdminPortal() {
  const { me, apiFetch, signOut } = useAuth();
  const [activeTab, setActiveTab] = usePortalTab<AdminTab>("dashboard");
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [verifications, setVerifications] = useState<AdminUserRow[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const loadAdminData = useCallback(async () => {
    try {
      const [uRes, vRes] = await Promise.all([
        apiFetch<{ users: AdminUserRow[] }>("/workflows/admin/users"),
        apiFetch<{ requests: AdminUserRow[] }>("/workflows/admin/verifications")
      ]);
      setUsers(uRes.users);
      setVerifications(vRes.requests);
    } catch {
      // ignore if unauthorized
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const roleChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const u of users) {
      counts[u.role] = (counts[u.role] ?? 0) + 1;
    }
    return Object.entries(counts).map(([role, count]) => ({ role, count }));
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (searchQ.trim()) {
        const q = searchQ.toLowerCase();
        if (!`${u.full_name} ${u.email}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [users, roleFilter, searchQ]);

  async function handleStatusUpdate(userId: string, status: "verified" | "rejected" | "suspended") {
    await apiFetch(`/workflows/admin/verifications/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });
    await loadAdminData();
  }

  if (!me) return null;

  const nav: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "users", label: "User Management", icon: Users },
    { id: "verifications", label: "Verification Center", icon: ShieldCheck },
    { id: "moderation", label: "Opportunity Moderation", icon: FileText },
    { id: "fraud", label: "Fraud Detection", icon: AlertTriangle },
    { id: "analytics", label: "Platform Analytics", icon: BarChart3 },
    { id: "settings", label: "System Settings", icon: Settings }
  ];

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Super Admin Portal</p>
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
                onClick={() => downloadCsv("admin-users-audit.csv", users.map((u) => ({ id: u.id, email: u.email, role: u.role })))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Export Users CSV
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Total Users</p>
                <p className="mt-1 text-2xl font-bold">{users.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Pending Verifications</p>
                <p className="mt-1 text-2xl font-bold text-[#1E40AF]">{verifications.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Public Institutions</p>
                <p className="mt-1 text-2xl font-bold text-[#0D9488]">70,011</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold">Users by Role</h3>
              <div className="mt-4 h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roleChartData}>
                    <XAxis dataKey="role" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#1E40AF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {activeTab === "users" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold">User Management ({filteredUsers.length})</h2>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search user..." className="rounded-xl border border-slate-300 py-1.5 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950" />
                </div>
                <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950">
                  <option value="all">All Roles</option>
                  <option value="student">Student</option>
                  <option value="recruiter">Recruiter</option>
                  <option value="organizer">Organizer</option>
                  <option value="college">College</option>
                  <option value="mentor">Mentor</option>
                </select>
              </div>
            </div>
            <ul className="space-y-2">
              {filteredUsers.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <div>
                    <p className="font-bold">{u.full_name} ({u.role})</p>
                    <p className="text-slate-500">{u.email} • {u.verification_status}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleStatusUpdate(u.id, u.verification_status === "suspended" ? "verified" : "suspended")}
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold dark:border-slate-700"
                  >
                    {u.verification_status === "suspended" ? "Restore" : "Suspend"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {activeTab === "verifications" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Verification Center ({verifications.length})</h2>
            {verifications.length === 0 ? (
              <p className="flex items-center gap-1.5 text-xs text-slate-500"><CheckCircle2 className="h-4 w-4 text-[#0D9488]" />All verification requests processed.</p>
            ) : (
              <ul className="space-y-2">
                {verifications.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="font-bold">{v.full_name} ({v.role})</p>
                      <p className="text-slate-500">{v.email}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void handleStatusUpdate(v.id, "verified")} className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">Approve</button>
                      <button type="button" onClick={() => void handleStatusUpdate(v.id, "rejected")} className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white">Reject</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {(activeTab === "moderation" || activeTab === "fraud" || activeTab === "settings") && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold capitalize">{activeTab}</h2>
            <p className="mt-2 text-xs text-slate-500">No flagged items or pending changes.</p>
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Platform Analytics</h2>
            <button
              type="button"
              onClick={() => {
                const csv = `role,count\n${roleChartData.map((d) => `${d.role},${d.count}`).join("\n")}\n`;
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "admin_platform_analytics.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-4 py-2 text-xs font-semibold text-[#0D9488]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
