import { useEffect, useState } from "react";
import { Award, BookOpen, CheckCircle2, FileText, MessageSquare, ShieldCheck, Upload, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function LearningRoadmap() {
  const [domain, setDomain] = useState("Data Science & Analytics");
  const [completedDays, setCompletedDays] = useState<number[]>([1]);

  const tasks = [
    { day: 1, title: "SQL Joins, Aggregations & Window Functions", level: "Beginner" },
    { day: 2, title: "Python Pandas Data Cleaning & EDA", level: "Beginner" },
    { day: 3, title: "Power BI Interactive Dashboards & DAX", level: "Intermediate" },
    { day: 4, title: "Statistical Hypothesis Testing & A/B Analysis", level: "Intermediate" },
    { day: 5, title: "End-to-End Portfolio Case Study", level: "Advanced" }
  ];

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <BookOpen className="h-5 w-5 text-[#1E40AF]" />
            30 / 60 / 90-Day Learning Roadmap
          </h2>
          <p className="text-xs text-slate-500">Domain: {domain}</p>
        </div>
        <select
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
        >
          <option>Data Science &amp; Analytics</option>
          <option>Full-Stack Software Engineering</option>
          <option>AI &amp; Machine Learning</option>
          <option>Cybersecurity &amp; Cloud</option>
          <option>Government &amp; Banking Exams</option>
        </select>
      </div>

      <ul className="space-y-2.5">
        {tasks.map((t) => {
          const done = completedDays.includes(t.day);
          return (
            <li
              key={t.day}
              className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
            >
              <div>
                <p className="text-sm font-semibold">{t.title}</p>
                <p className="text-[11px] text-slate-500">Sprint {t.day} • {t.level}</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCompletedDays((prev) =>
                    prev.includes(t.day) ? prev.filter((d) => d !== t.day) : [...prev, t.day]
                  )
                }
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  done ? "bg-emerald-600 text-white" : "border border-slate-300 dark:border-slate-700"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {done ? "Completed" : "Mark Done"}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function StudentExtraModules({ section }: { section: "interview" | "passport" | "vault" | "mentorship" }) {
  const { me, apiFetch } = useAuth();
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [mentors, setMentors] = useState<Array<{ id: string; full_name: string; email: string }>>([]);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);

  useEffect(() => {
    if (section === "mentorship") {
      apiFetch<{ mentors: Array<{ id: string; full_name: string; email: string }> }>("/workflows/mentors")
        .then((d) => setMentors(d.mentors))
        .catch(() => {});
    }
  }, [section, apiFetch]);

  if (section === "interview") {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <MessageSquare className="h-5 w-5 text-[#1E40AF]" />
          AI Mock Interview Practice
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Question: &ldquo;Tell me about a project where you used data or code to solve a real problem.&rdquo;
        </p>
        <textarea
          rows={4}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Type your STAR-format response..."
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        <button
          type="button"
          onClick={() =>
            setFeedback(
              answer.trim().length >= 40
                ? "Good structure. Tip: Add a specific measurable metric (e.g., reduced latency by 30%)."
                : "Please write at least 40 characters for a meaningful evaluation."
            )
          }
          className="rounded-xl bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white"
        >
          Evaluate Answer
        </button>
        {feedback && <p className="text-xs font-medium text-[#0D9488]">{feedback}</p>}
      </div>
    );
  }

  if (section === "passport") {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Award className="h-5 w-5 text-[#0D9488]" />
          Verified Skill Passport
        </h2>
        <p className="text-xs text-slate-500">
          Account: {me?.user.email} • Badges are issued only after verified assessments.
        </p>
        <div className="rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800">
          <ShieldCheck className="mb-1 h-5 w-5 text-emerald-600" />
          <p className="font-bold">Email Identity Verified</p>
          <p className="text-slate-500">0 skill assessments completed yet.</p>
        </div>
      </div>
    );
  }

  if (section === "vault") {
    return (
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <FileText className="h-5 w-5 text-[#1E40AF]" />
          Private Document Vault
        </h2>
        <p className="text-xs text-slate-500">
          Your resumes, marksheets, and certificates are private and protected by user-scoped RLS.
        </p>
        <div className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 p-6 text-xs text-slate-500 dark:border-slate-700">
          <Upload className="h-4 w-4" />
          <span>Use Resume Center to upload and manage private PDF/DOCX resumes.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Users className="h-5 w-5 text-[#0D9488]" />
        Find a Verified Mentor ({mentors.length})
      </h2>
      {bookingMsg && <p className="text-xs font-semibold text-[#0D9488]">{bookingMsg}</p>}
      {mentors.length === 0 ? (
        <p className="text-xs text-slate-500">
          No verified mentors available yet. Verified mentors will appear here once approved.
        </p>
      ) : (
        <ul className="space-y-2">
          {mentors.map((m) => (
            <li key={m.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
              <div>
                <p className="font-bold">{m.full_name}</p>
                <p className="text-slate-500">{m.email}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiFetch("/workflows/mentors/book", {
                    method: "POST",
                    body: JSON.stringify({ mentorId: m.id, topic: "Career Guidance" })
                  });
                  setBookingMsg(`Booking request sent to ${m.full_name}.`);
                }}
                className="rounded-lg bg-[#1E40AF] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Book Session
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
