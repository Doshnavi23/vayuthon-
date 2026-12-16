import { useEffect, useState, type ReactNode } from "react";
import { NavLink, Link } from "react-router-dom";
import {
  Activity,
  Briefcase,
  Building2,
  Compass,
  GraduationCap,
  Landmark,
  Layers,
  Lock,
  Menu,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trophy,
  UserCheck,
  X
} from "lucide-react";
import type { HealthPayload } from "@yuva-bharath/shared";
import { useTheme } from "../../context/ThemeContext";
import { apiClient } from "../../lib/api";
import { Badge } from "../ui/Primitives";

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  badge?: string;
}

const CORE_NAV: NavItem[] = [
  { to: "/", label: "Foundation Overview", icon: <Compass className="h-4 w-4" /> },
  { to: "/roles", label: "RBAC & Privacy Matrix", icon: <ShieldCheck className="h-4 w-4" /> },
  { to: "/auth", label: "Auth & Onboarding", icon: <Lock className="h-4 w-4" />, badge: "Phase 2" }
];

const PORTAL_NAV: NavItem[] = [
  { to: "/portal/student", label: "Student Portal", icon: <GraduationCap className="h-4 w-4" /> },
  { to: "/portal/recruiter", label: "Recruiter Portal", icon: <Briefcase className="h-4 w-4" /> },
  { to: "/portal/organizer", label: "Organizer Portal", icon: <Trophy className="h-4 w-4" /> },
  { to: "/portal/college", label: "College Portal", icon: <Building2 className="h-4 w-4" /> },
  { to: "/portal/mentor", label: "Mentor Portal", icon: <UserCheck className="h-4 w-4" /> },
  { to: "/portal/government", label: "Government Portal", icon: <Landmark className="h-4 w-4" /> },
  { to: "/portal/admin", label: "Admin Portal", icon: <Layers className="h-4 w-4" /> }
];

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  const checkApiHealth = async () => {
    setCheckingHealth(true);
    setHealthError(null);
    try {
      const data = await apiClient.getHealth();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setHealthError(err instanceof Error ? err.message : "API unreachable");
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    void checkApiHealth();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-6">
        <div className="flex items-center gap-3 px-2 pt-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F1F4B] text-white dark:bg-blue-600">
            <span className="text-sm font-bold tracking-tight">YB</span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              YUVA BHARATH
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Phase 1 Shell
            </p>
          </div>
        </div>

        <nav aria-label="Primary navigation" className="space-y-5">
          <div>
            <p className="px-2.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              Platform Foundation
            </p>
            <ul className="mt-2 space-y-1">
              {CORE_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300"
                          : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge && <Badge tone="neutral">{item.badge}</Badge>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="px-2.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
              Seven Portal Routes
            </p>
            <ul className="mt-2 space-y-1">
              {PORTAL_NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#0F1F4B] text-white dark:bg-blue-600"
                          : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70"
                      }`
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Zero-PII Architecture
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Server-side RBAC, Supabase RLS, and k-anonymous regional intelligence enforced by design.
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#071024] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white p-4 lg:block dark:border-slate-800 dark:bg-[#0B1736]">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0B1736]">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-15 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 dark:border-slate-800 dark:bg-[#0B1736]/95">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                From Student Potential to Real Opportunities
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void checkApiHealth()}
              aria-label="Refresh API status"
              title="Click to re-check backend API health"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Activity
                className={`h-3.5 w-3.5 ${
                  health ? "text-teal-600 dark:text-teal-400" : "text-rose-600 dark:text-rose-400"
                }`}
              />
              <span>
                {checkingHealth
                  ? "Checking API..."
                  : health
                  ? `API OK (v${health.version})`
                  : healthError
                  ? "API Offline"
                  : "API Unknown"}
              </span>
              <RefreshCw className={`h-3 w-3 ${checkingHealth ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <Link
              to="/auth"
              className="rounded-lg bg-[#0F1F4B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Sign In
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
