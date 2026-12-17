import { useState, type FormEvent } from "react";
import {
  Award,
  BarChart3,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  Plus,
  Printer,
  Trophy,
  Users
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

type OrganizerTab =
  | "dashboard"
  | "profile"
  | "create"
  | "participants"
  | "judging"
  | "certificates"
  | "analytics";

import { usePortalTab } from "../../hooks/usePortalTab";
import { BrandLogo } from "../../components/ui/BrandLogo";

export function OrganizerPortal() {
  const { me, apiFetch, signOut } = useAuth();
  const [activeTab, setActiveTab] = usePortalTab<OrganizerTab>("dashboard");

  const [eventName, setEventName] = useState("");
  const [eventCategory, setEventCategory] = useState<"hackathon" | "workshop" | "business_competition">("hackathon");
  const [eventDesc, setEventDesc] = useState("");
  const [teamMax, setTeamMax] = useState("4");
  const [eventMsg, setEventMsg] = useState<string | null>(null);

  const [certRecipient, setCertRecipient] = useState("");
  const [certEvent, setCertEvent] = useState("");
  const [certType, setCertType] = useState("Winner");
  const [certId] = useState(() => `YB-CERT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`);
  const [evalScore, setEvalScore] = useState<number | null>(null);

  if (!me) return null;

  const nav: Array<{ id: OrganizerTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "profile", label: "Organization Profile", icon: Building2 },
    { id: "create", label: "Create Event", icon: Plus },
    { id: "participants", label: "Participants & Teams", icon: Users },
    { id: "judging", label: "Judging & Leaderboard", icon: ClipboardCheck },
    { id: "certificates", label: "Certificates", icon: Award },
    { id: "analytics", label: "Analytics", icon: BarChart3 }
  ];

  async function handlePublishEvent(e: FormEvent) {
    e.preventDefault();
    if (eventName.trim().length < 3 || eventDesc.trim().length < 10) return;
    setEventMsg(null);
    await apiFetch("/workflows/opportunities", {
      method: "POST",
      body: JSON.stringify({
        title: `${eventName.trim()} (Max Team: ${teamMax})`,
        description: eventDesc.trim(),
        category: eventCategory,
        isRemote: true
      })
    });
    setEventName("");
    setEventDesc("");
    setEventMsg("Event published to public discovery & Student Portal.");
  }

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Organizer Portal</p>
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
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <Trophy className="h-5 w-5 text-[#1E40AF]" />
              <p className="mt-2 text-xs text-slate-500">Total Events</p>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <Users className="h-5 w-5 text-[#0D9488]" />
              <p className="mt-2 text-xs text-slate-500">Registrations</p>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <FileText className="h-5 w-5 text-[#1E40AF]" />
              <p className="mt-2 text-xs text-slate-500">Submissions</p>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <ClipboardCheck className="h-5 w-5 text-[#0D9488]" />
              <p className="mt-2 text-xs text-slate-500">Pending Reviews</p>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
          </div>
        )}

        {activeTab === "profile" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Organization Profile</h2>
            <p className="mt-2 text-xs text-slate-500">
              Verification Status: <span className="font-semibold capitalize">{me.user.verificationStatus}</span>
            </p>
          </div>
        )}

        {activeTab === "create" && (
          <form onSubmit={handlePublishEvent} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Create Event</h2>
            {eventMsg && <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]"><CheckCircle2 className="h-4 w-4" />{eventMsg}</p>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input required value={eventName} onChange={(e) => setEventName(e.target.value)} placeholder="Event Name" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <select value={eventCategory} onChange={(e) => setEventCategory(e.target.value as typeof eventCategory)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option value="hackathon">Hackathon</option>
                <option value="workshop">Workshop</option>
                <option value="business_competition">Competition</option>
              </select>
              <input type="number" min={1} max={10} value={teamMax} onChange={(e) => setTeamMax(e.target.value)} placeholder="Max Team Size" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
            </div>
            <textarea required rows={3} value={eventDesc} onChange={(e) => setEventDesc(e.target.value)} placeholder="Event structure, rounds, and prize pool..." className="w-full rounded-xl border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
              <Plus className="h-3.5 w-3.5" /> Publish Event
            </button>
          </form>
        )}

        {activeTab === "judging" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Judging &amp; Weighted Rubric</h2>
            <button
              type="button"
              onClick={async () => {
                const res = await apiFetch<{ weightedScore: number }>("/workflows/hackathons/evaluate", {
                  method: "POST",
                  body: JSON.stringify({ innovation: 90, technical: 85, impact: 88, feasibility: 80, presentation: 92 })
                });
                setEvalScore(res.weightedScore);
              }}
              className="rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white"
            >
              Calculate Sample Weighted Score
            </button>
            {evalScore !== null && (
              <p className="text-sm font-bold text-[#0D9488]">Weighted Score: {evalScore} / 100</p>
            )}
          </div>
        )}

        {activeTab === "certificates" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Certificate Generator</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input value={certRecipient} onChange={(e) => setCertRecipient(e.target.value)} placeholder="Participant Name" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <input value={certEvent} onChange={(e) => setCertEvent(e.target.value)} placeholder="Event Name" className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <select value={certType} onChange={(e) => setCertType(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                <option>Winner</option>
                <option>Runner-up</option>
                <option>Finalist</option>
                <option>Participation</option>
              </select>
            </div>
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-xs dark:border-slate-700">
              <p className="font-bold">Verification ID: {certId}</p>
              <p className="text-slate-500">{certRecipient || "Participant"} — {certType} ({certEvent || "Event"})</p>
            </div>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
              <Printer className="h-3.5 w-3.5" /> Print / Download PDF
            </button>
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Event Analytics</h2>
            <button
              type="button"
              onClick={() => {
                const csv = "metric,value\nevents,0\nregistrations,0\nsubmissions,0\n";
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "organizer_analytics.csv";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D9488] px-4 py-2 text-xs font-semibold text-[#0D9488]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
