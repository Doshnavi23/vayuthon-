import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Compass,
  FileText,
  GraduationCap,
  Landmark,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users
} from "lucide-react";
import { DEMO_OPPORTUNITIES } from "../../data/demoOpportunities";
import { HeroSlider } from "./HeroSlider";

const CATEGORIES = [
  { label: "Jobs", to: "/opportunities/jobs", icon: Briefcase, bg: "bg-blue-50 dark:bg-blue-950/40", text: "text-[#1E40AF] dark:text-blue-300" },
  { label: "Internships", to: "/opportunities/internships", icon: Compass, bg: "bg-teal-50 dark:bg-teal-950/40", text: "text-[#0D9488] dark:text-teal-300" },
  { label: "Hackathons", to: "/opportunities/competitions", icon: Trophy, bg: "bg-amber-50 dark:bg-amber-950/40", text: "text-amber-600 dark:text-amber-300" },
  { label: "Competitions", to: "/opportunities/competitions", icon: Award, bg: "bg-indigo-50 dark:bg-indigo-950/40", text: "text-indigo-600 dark:text-indigo-300" },
  { label: "Government Jobs", to: "/opportunities/government-jobs", icon: Landmark, bg: "bg-emerald-50 dark:bg-emerald-950/40", text: "text-emerald-700 dark:text-emerald-300" },
  { label: "Scholarships", to: "/opportunities/scholarships", icon: GraduationCap, bg: "bg-purple-50 dark:bg-purple-950/40", text: "text-purple-700 dark:text-purple-300" },
  { label: "Mentorship", to: "/opportunities/mentors", icon: Users, bg: "bg-rose-50 dark:bg-rose-950/40", text: "text-rose-600 dark:text-rose-300" },
  { label: "Learning", to: "/opportunities/courses", icon: BookOpen, bg: "bg-cyan-50 dark:bg-cyan-950/40", text: "text-cyan-700 dark:text-cyan-300" }
];

const AI_FEATURES = [
  { title: "AI Career Digital Twin", desc: "Skill radar & what-if role compatibility.", icon: Sparkles },
  { title: "Intelligent Resume Builder", desc: "5 templates, ATS score & DOCX export.", icon: FileText },
  { title: "AI Mock Interview", desc: "Role-specific practice in EN, TE & HI.", icon: MessageSquare },
  { title: "Skill Passport", desc: "Evidence-based verified skill credentials.", icon: Award },
  { title: "Job Safety Center", desc: "Deterministic scam & fee risk checker.", icon: ShieldCheck }
];

const ROLES = [
  { title: "Students", desc: "Build your Digital Twin, verify skills & apply.", to: "/auth?mode=register" },
  { title: "Recruiters", desc: "Post verified jobs & shortlist matched talent.", to: "/auth?mode=register" },
  { title: "Colleges & TPOs", desc: "Track campus drives & placement readiness.", to: "/auth?mode=register" },
  { title: "Organizers", desc: "Host hackathons, judging & certificates.", to: "/auth?mode=register" },
  { title: "Mentors", desc: "Guide students with 1:1 sessions & tasks.", to: "/auth?mode=register" },
  { title: "Government", desc: "Zero-PII regional skill & employment insights.", to: "/auth?mode=login" }
];

export function HomePage() {
  return (
    <div className="space-y-14 pb-8">
      <HeroSlider />

      {/* 2. Eight Pastel Category Cards */}
      <section>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Explore by Category</h2>
          <Link to="/opportunities/jobs" className="text-xs font-semibold text-[#3157D5] hover:underline">
            View all
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.label}
                to={cat.to}
                className={`flex flex-col items-center rounded-2xl border border-slate-200/80 p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 ${cat.bg}`}
              >
                <Icon className={`h-6 w-6 ${cat.text}`} />
                <span className="mt-2.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                  {cat.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Opportunities */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Featured Opportunities</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Demonstration fixtures — live listings appear as organizations verify.
            </p>
          </div>
          <Link to="/opportunities/jobs" className="text-xs font-semibold text-[#3157D5] hover:underline">
            Browse all
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DEMO_OPPORTUNITIES.slice(0, 6).map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-[#3157D5] hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {item.category.replace("-", " ")}
                  </span>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    Demo Listing
                  </span>
                </div>
                <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-1 text-xs font-medium text-slate-600 dark:text-slate-400">{item.organization}</p>
                <p className="mt-2 text-xs text-slate-500">
                  {item.location} • {item.workMode} • <span className="font-semibold text-[#0D9488]">{item.compensation}</span>
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">Deadline: {item.deadline}</span>
                <Link to={`/opportunities/${item.category}`} className="text-xs font-semibold text-[#3157D5] hover:underline dark:text-teal-400">
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. AI Career Features Showcase */}
      <section>
        <h2 className="mb-5 text-xl font-bold text-slate-900 dark:text-white">Intelligent Career Tools</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {AI_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <Icon className="h-5 w-5 text-[#3157D5]" />
                <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Role-Based Ecosystem */}
      <section>
        <h2 className="mb-5 text-xl font-bold text-slate-900 dark:text-white">Built for Every Stakeholder</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ROLES.map((r) => (
            <Link
              key={r.title}
              to={r.to}
              className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-[#0D9488] dark:border-slate-800 dark:bg-slate-900"
            >
              <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{r.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
