import { useState, type FormEvent } from "react";
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  LayoutDashboard,
  LogOut,
  Plus,
  Sparkles,
  User,
  Users
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

type MentorTab = "dashboard" | "profile" | "availability" | "bookings" | "assignments" | "ai" | "analytics";

import { usePortalTab } from "../../hooks/usePortalTab";
import { BrandLogo } from "../../components/ui/BrandLogo";

export function MentorPortal() {
  const { me, apiFetch, signOut } = useAuth();
  const [activeTab, setActiveTab] = usePortalTab<MentorTab>("dashboard");

  const [slots, setSlots] = useState<Array<{ id: string; date: string; time: string; duration: string }>>([]);
  const [slotDate, setSlotDate] = useState("");
  const [slotTime, setSlotTime] = useState("");
  const [slotDuration, setSlotDuration] = useState("45 min");

  const [aiTopic, setAiTopic] = useState("");
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  if (!me) return null;

  const nav: Array<{ id: MentorTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "profile", label: "Professional Profile", icon: User },
    { id: "availability", label: "Availability Calendar", icon: Calendar },
    { id: "bookings", label: "Bookings & Sessions", icon: Users },
    { id: "assignments", label: "Assignments", icon: ClipboardList },
    { id: "ai", label: "AI Session Prep", icon: Sparkles },
    { id: "analytics", label: "Analytics", icon: BookOpen }
  ];

  function handleAddSlot(e: FormEvent) {
    e.preventDefault();
    if (!slotDate || !slotTime) return;
    setSlots((prev) => [
      ...prev,
      { id: `${slotDate}-${slotTime}`, date: slotDate, time: slotTime, duration: slotDuration }
    ]);
    setSlotDate("");
    setSlotTime("");
  }

  async function handleAiPrep(e: FormEvent) {
    e.preventDefault();
    if (!aiTopic.trim()) return;
    setAiLoading(true);
    try {
      const res = await apiFetch<{ reply: string }>("/workflows/ai-assist", {
        method: "POST",
        body: JSON.stringify({
          prompt: `As a mentor, prepare 3 focused mentoring questions and 1 practical assignment for: ${aiTopic.trim()}`,
          language: "en"
        })
      });
      setAiReply(res.reply);
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
      <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
        <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="mb-3">
            <BrandLogo size="sm" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Mentor Portal</p>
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
              <p className="text-xs text-slate-500">Total Mentees</p>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Available Slots</p>
              <p className="mt-1 text-2xl font-bold text-[#1E40AF]">{slots.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Pending Requests</p>
              <p className="mt-1 text-2xl font-bold text-[#0D9488]">0</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs text-slate-500">Completed Sessions</p>
              <p className="mt-1 text-2xl font-bold">0</p>
            </div>
          </div>
        )}

        {activeTab === "profile" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Mentor Profile</h2>
            <p className="mt-2 text-xs text-slate-500">
              Verification Status: <span className="font-semibold capitalize">{me.user.verificationStatus}</span>
            </p>
          </div>
        )}

        {activeTab === "availability" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Availability Calendar</h2>
            <form onSubmit={handleAddSlot} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <input type="date" required value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
              <input type="time" required value={slotTime} onChange={(e) => setSlotTime(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
              <select value={slotDuration} onChange={(e) => setSlotDuration(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
                <option>30 min</option>
                <option>45 min</option>
                <option>60 min</option>
              </select>
              <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#1E40AF] px-3 py-2 text-xs font-semibold text-white">
                <Plus className="h-3.5 w-3.5" /> Add Slot
              </button>
            </form>
            <ul className="space-y-2">
              {slots.map((s) => (
                <li key={s.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  <span className="flex items-center gap-2 font-semibold"><CheckCircle2 className="h-4 w-4 text-[#0D9488]" />{s.date} at {s.time} ({s.duration})</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(activeTab === "bookings" || activeTab === "assignments") && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold capitalize">{activeTab}</h2>
            <p className="mt-2 text-xs text-slate-500">No {activeTab} yet.</p>
          </div>
        )}

        {activeTab === "ai" && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="h-5 w-5 text-[#1E40AF]" />AI Session Preparation</h2>
            <form onSubmit={handleAiPrep} className="flex gap-2">
              <input value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="Topic (e.g. Data Analyst Mock Interview)" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" disabled={aiLoading} className="rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white">
                {aiLoading ? "Generating..." : "Generate Prep"}
              </button>
            </form>
            {aiReply && <div className="rounded-xl bg-slate-50 p-4 text-xs whitespace-pre-wrap dark:bg-slate-950">{aiReply}</div>}
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Mentorship Analytics</h2>
            <button
              type="button"
              onClick={() => {
                const csv = `metric,value\nslots,${slots.length}\nsessions,0\n`;
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "mentor_analytics.csv";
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
