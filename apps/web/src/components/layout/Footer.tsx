import { Link } from "react-router-dom";
import { BrandLogo } from "../ui/BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#071024]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <BrandLogo size="md" />
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            From Student Potential to Real Opportunities. Verified skills, smart applications, and
            opportunity discovery across India.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Opportunities
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <li><Link to="/opportunities/jobs" className="hover:text-[#1E40AF]">Jobs</Link></li>
            <li><Link to="/opportunities/internships" className="hover:text-[#1E40AF]">Internships</Link></li>
            <li><Link to="/opportunities/competitions" className="hover:text-[#1E40AF]">Competitions &amp; Hackathons</Link></li>
            <li><Link to="/opportunities/government-jobs" className="hover:text-[#1E40AF]">Government Jobs</Link></li>
            <li><Link to="/opportunities/scholarships" className="hover:text-[#1E40AF]">Scholarships</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Ecosystem
          </h3>
          <ul className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
            <li><Link to="/opportunities/courses" className="hover:text-[#1E40AF]">Learning &amp; Courses</Link></li>
            <li><Link to="/opportunities/mentors" className="hover:text-[#1E40AF]">Mentorship</Link></li>
            <li><Link to="/auth?mode=register" className="hover:text-[#1E40AF]">For Recruiters &amp; Colleges</Link></li>
            <li><Link to="/auth?mode=login" className="hover:text-[#1E40AF]">Government &amp; Admin Sign In</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
            Trust &amp; Privacy
          </h3>
          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Consent-first skill verification, private student document vault, and zero-PII regional
            analytics.
          </p>
        </div>
      </div>
      <div className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-slate-800">
        © {new Date().getFullYear()} YUVA BHARATH. All rights reserved.
      </div>
    </footer>
  );
}
