import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Compass, Home, User } from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function PublicLayout({
  children,
  fullWidth = false
}: {
  children: ReactNode;
  fullWidth?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-16 text-slate-900 dark:bg-[#071024] dark:text-slate-100 lg:pb-0">
      <Navbar />
      <main className={`flex-1 ${fullWidth ? "" : "mx-auto w-full max-w-7xl px-4 py-8 sm:px-6"}`}>
        {children}
      </main>
      <Footer />

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white/95 py-2 backdrop-blur dark:border-slate-800 dark:bg-[#071024]/95 lg:hidden"
      >
        <Link to="/" className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          <Home className="h-4 w-4" />
          Home
        </Link>
        <Link to="/opportunities/jobs" className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          <Briefcase className="h-4 w-4" />
          Jobs
        </Link>
        <Link to="/opportunities/internships" className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
          <Compass className="h-4 w-4" />
          Internships
        </Link>
        <Link to="/portal/student" className="flex flex-col items-center gap-0.5 text-[10px] font-semibold text-[#1E40AF] dark:text-teal-400">
          <User className="h-4 w-4" />
          Portal
        </Link>
      </nav>
    </div>
  );
}
