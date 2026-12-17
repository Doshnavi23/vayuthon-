import { useEffect, useState, type FormEvent } from "react";
import {
  BarChart3,
  CheckCircle2,
  Download,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPin,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "../../context/AuthContext";
import { IndiaMap } from "./IndiaMap";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:4000/api/v1";

type GovTab = "dashboard" | "map" | "skills" | "schemes" | "policy" | "reports";

import { usePortalTab } from "../../hooks/usePortalTab";
import { downloadCsv } from "../../utils/exportCsv";
import { BrandLogo } from "../../components/ui/BrandLogo";

export function GovernmentPortal() {
  const { me, apiFetch, signOut } = useAuth();
  const [activeTab, setActiveTab] = usePortalTab<GovTab>("dashboard");
  const [states, setStates] = useState<Array<{ code: string; name: string }>>([]);
  const [selectedState, setSelectedState] = useState("AP");
  const [mapLayer, setMapLayer] = useState("Institutions & Skill Readiness");
  const [districts, setDistricts] = useState<string[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");

  const [schemeTitle, setSchemeTitle] = useState("");
  const [schemeCategory, setSchemeCategory] = useState<"government_job" | "scholarship">("government_job");
  const [schemeDesc, setSchemeDesc] = useState("");
  const [schemeMsg, setSchemeMsg] = useState<string | null>(null);

  const [policyQ, setPolicyQ] = useState("");
  const [policyReply, setPolicyReply] = useState<string | null>(null);
  const [policyLoading, setPolicyLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE_URL}/locations/states`)
      .then((r) => r.json())
      .then((j) => setStates(j.data?.states ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedState) return;
    fetch(`${API_BASE_URL}/locations/districts?state=${encodeURIComponent(selectedState)}`)
      .then((r) => r.json())
      .then((j) => setDistricts(j.data?.districts ?? []))
      .catch(() => {});
  }, [selectedState]);

  if (!me) return null;

  const nav: Array<{ id: GovTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Overview", icon: LayoutDashboard },
    { id: "map", label: "State & District Intelligence", icon: MapPin },
    { id: "skills", label: "Skill Demand & Gaps", icon: BarChart3 },
    { id: "schemes", label: "Government Schemes", icon: Landmark },
    { id: "policy", label: "AI Policy Assistant", icon: Sparkles },
    { id: "reports", label: "Reports & Exports", icon: Download }
  ];

  async function handlePublishScheme(e: FormEvent) {
    e.preventDefault();
    if (schemeTitle.trim().length < 3 || schemeDesc.trim().length < 10) return;
    setSchemeMsg(null);
    await apiFetch("/workflows/opportunities", {
      method: "POST",
      body: JSON.stringify({
        title: schemeTitle.trim(),
        description: schemeDesc.trim(),
        category: schemeCategory,
        locationState: selectedState,
        isRemote: false
      })
    });
    setSchemeTitle("");
    setSchemeDesc("");
    setSchemeMsg("Scheme published to eligible students.");
  }

  async function handlePolicyAsk(e: FormEvent) {
    e.preventDefault();
    if (!policyQ.trim()) return;
    setPolicyLoading(true);
    try {
      const res = await apiFetch<{ reply: string }>("/workflows/ai-assist", {
        method: "POST",
        body: JSON.stringify({
          prompt: `Government Policy Question (Aggregate Zero-PII context for state ${selectedState}): ${policyQ.trim()}`,
          language: "en"
        })
      });
      setPolicyReply(res.reply);
    } finally {
      setPolicyLoading(false);
    }
  }

  const regionalChartData = [
    { metric: "States", count: states.length || 36 },
    { metric: "Districts", count: districts.length }
  ];

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Government Portal</p>
          <h2 className="mt-1 truncate text-base font-bold text-slate-900 dark:text-white">{me.user.fullName}</h2>
          <p className="truncate text-xs text-slate-500">Regional Analytics Access</p>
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
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs font-medium text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Privacy Guard Active: Minimum k-anonymity threshold k &gt;= 10 enforced. Zero individual student PII exposed.</span>
        </div>

        {activeTab === "dashboard" && (
          <>
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => downloadCsv("government-regional-analytics.csv", states.map((s) => ({ code: s.code, name: s.name })))}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Export Aggregate CSV
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">States &amp; UTs</p>
                <p className="mt-1 text-2xl font-bold">{states.length || 36}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Districts ({selectedState})</p>
                <p className="mt-1 text-2xl font-bold text-[#1E40AF]">{districts.length}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">Institutions (AISHE)</p>
                <p className="mt-1 text-2xl font-bold text-[#0D9488]">70,011</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-base font-bold">Regional Coverage</h3>
              <div className="mt-4 h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={regionalChartData}>
                    <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}

        {(activeTab === "map" || activeTab === "skills") && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">State &amp; District Drill-Down</h2>
              <select value={mapLayer} onChange={(e) => setMapLayer(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950">
                <option>Institutions &amp; Skill Readiness</option>
                <option>Job Opportunities</option>
                <option>Skill Shortages</option>
                <option>Training Participation</option>
              </select>
            </div>
            <IndiaMap
              selectedState={selectedState}
              onSelectState={(code) => {
                setSelectedState(code);
                setSelectedDistrict("");
              }}
              layer={mapLayer}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <select value={selectedState} onChange={(e) => { setSelectedState(e.target.value); setSelectedDistrict(""); }} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                {states.map((s) => (
                  <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                ))}
              </select>
              <select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="">All Districts ({districts.length})</option>
                {districts.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <p className="text-xs text-slate-500">
              Aggregate cohort cells with fewer than 10 students are suppressed automatically.
            </p>
          </div>
        )}

        {activeTab === "schemes" && (
          <form onSubmit={handlePublishScheme} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Publish Government Scheme / Notification</h2>
            {schemeMsg && <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]"><CheckCircle2 className="h-4 w-4" />{schemeMsg}</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input required value={schemeTitle} onChange={(e) => setSchemeTitle(e.target.value)} placeholder="Scheme or Exam Title" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <select value={schemeCategory} onChange={(e) => setSchemeCategory(e.target.value as "government_job" | "scholarship")} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="government_job">Government Recruitment</option>
                <option value="scholarship">Scholarship / Skill Scheme</option>
              </select>
            </div>
            <textarea required rows={3} value={schemeDesc} onChange={(e) => setSchemeDesc(e.target.value)} placeholder="Eligibility, deadlines, and official source URL..." className="w-full rounded-xl border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Publish Scheme
            </button>
          </form>
        )}

        {activeTab === "policy" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="h-5 w-5 text-[#1E40AF]" />AI Policy Assistant (Zero-PII)</h2>
            <form onSubmit={handlePolicyAsk} className="flex gap-2">
              <input value={policyQ} onChange={(e) => setPolicyQ(e.target.value)} placeholder="Ask about regional skill gaps or training priorities..." className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" disabled={policyLoading} className="rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
                {policyLoading ? "Analyzing..." : "Ask"}
              </button>
            </form>
            {policyReply && <div className="rounded-xl bg-slate-50 p-4 text-xs whitespace-pre-wrap dark:bg-slate-950">{policyReply}</div>}
          </div>
        )}

        {activeTab === "reports" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Aggregate Reports</h2>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const csv = `state_code,district,k_anonymity_min\n${selectedState},${selectedDistrict || "ALL"},10\n`;
                  const blob = new Blob([csv], { type: "text/csv" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `gov_report_${selectedState}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-4 py-2 text-xs font-semibold text-[#0D9488]"
              >
                <Download className="h-3.5 w-3.5" /> Export Aggregate CSV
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
