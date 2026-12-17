import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  Bookmark,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  User,
  X
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { BrandLogo } from "../ui/BrandLogo";

const PRIMARY_LINKS = [
  { to: "/", label: "Home" },
  { to: "/opportunities/jobs", label: "Jobs" },
  { to: "/opportunities/internships", label: "Internships" },
  { to: "/opportunities/competitions", label: "Competitions" },
  { to: "/opportunities/government-jobs", label: "Government Jobs" },
  { to: "/opportunities/courses", label: "Learn" },
  { to: "/opportunities/mentors", label: "Mentorship" }
];

const MORE_LINKS = [
  { to: "/opportunities/scholarships", label: "Scholarships" },
  { to: "/opportunities/courses", label: "Higher Studies & Courses" },
  { to: "/portal/student", label: "AI Career Assistant" },
  { to: "/portal/student", label: "Resume Builder & ATS" },
  { to: "/portal/student", label: "Skill Verification" },
  { to: "/portal/student", label: "Career Digital Twin" }
];

export function Navbar({ onSearchOpen }: { onSearchOpen?: () => void }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { session, me, apiFetch, signOut } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: string; title?: string; message?: string; is_read?: boolean }>>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!session) return;
    apiFetch<{ notifications: typeof notifications; unreadCount: number }>("/workflows/notifications")
      .then((d) => {
        setNotifications(d.notifications);
        setUnreadCount(d.unreadCount);
      })
      .catch(() => {});
  }, [session, apiFetch]);

  const displayName = me?.user.fullName ?? session?.user.email?.split("@")[0] ?? "Account";
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#071024]/95">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
        {/* Left: Official Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center">
          <BrandLogo size="md" />
        </Link>

        {/* Center: Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          {PRIMARY_LINKS.map((item) => (
            <NavLink
              key={item.to + item.label}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? "bg-blue-50 text-[#1E40AF] dark:bg-blue-950/60 dark:text-blue-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              More
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {moreOpen && (
              <div
                onMouseLeave={() => setMoreOpen(false)}
                className="absolute left-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900"
              >
                {MORE_LINKS.map((m) => (
                  <Link
                    key={m.label}
                    to={m.to}
                    onClick={() => setMoreOpen(false)}
                    className="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {m.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => (onSearchOpen ? onSearchOpen() : navigate("/opportunities/jobs"))}
            aria-label="Search opportunities"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Search</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {session ? (
            <div className="relative flex items-center gap-1.5">
              <Link
                to="/portal/student"
                aria-label="Saved opportunities"
                className="hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 sm:inline-flex"
              >
                <Bookmark className="h-4 w-4" />
              </Link>
              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifications"
                  className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 top-11 w-72 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                    <p className="px-2 py-1 text-xs font-bold">Notifications ({unreadCount} unread)</p>
                    {notifications.length === 0 ? (
                      <p className="px-2 py-3 text-xs text-slate-500">No notifications yet.</p>
                    ) : (
                      <ul className="max-h-56 space-y-1 overflow-y-auto">
                        {notifications.map((n) => (
                          <li key={n.id} className="rounded-lg p-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800">
                            <p className="font-semibold">{n.title || "Update"}</p>
                            <p className="text-slate-500">{n.message}</p>
                            {!n.is_read && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await apiFetch(`/workflows/notifications/${n.id}/read`, { method: "PATCH" });
                                  setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
                                  setUnreadCount((c) => Math.max(0, c - 1));
                                }}
                                className="mt-1 text-[11px] font-semibold text-[#1E40AF]"
                              >
                                Mark as read
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1E40AF] text-[11px] font-bold text-white">
                  {initials}
                </span>
                <span className="hidden max-w-[110px] truncate sm:inline">{displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate(me?.user.role ? `/portal/${me.user.role}` : "/onboarding");
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <User className="h-3.5 w-3.5" />
                    My Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setProfileOpen(false);
                      await signOut();
                      navigate("/", { replace: true });
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/auth?mode=login"
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Login
              </Link>
              <Link
                to="/auth?mode=register"
                className="rounded-xl bg-[#1E40AF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                Register
              </Link>
              <Link
                to="/auth?mode=register"
                className="hidden rounded-xl border border-[#0D9488] px-3 py-2 text-xs font-semibold text-[#0D9488] hover:bg-teal-50 dark:hover:bg-teal-950/40 xl:inline-flex"
              >
                Host Opportunity
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="rounded-xl border border-slate-200 p-2 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {PRIMARY_LINKS.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {item.label}
              </Link>
            ))}
          </div>
          {!session && (
            <div className="mt-4 flex gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <Link
                to="/auth?mode=login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-xl border border-slate-300 py-2 text-center text-xs font-semibold"
              >
                Login
              </Link>
              <Link
                to="/auth?mode=register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-xl bg-[#1E40AF] py-2 text-center text-xs font-semibold text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
