import { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Bookmark, Search } from "lucide-react";
import { DEMO_OPPORTUNITIES, type OpportunityItem } from "../../data/demoOpportunities";
import { useAuth } from "../../context/AuthContext";

const CATEGORY_LABELS: Record<string, string> = {
  jobs: "Jobs",
  internships: "Internships",
  competitions: "Competitions & Hackathons",
  "government-jobs": "Government Jobs",
  scholarships: "Scholarships",
  courses: "Courses & Learning",
  mentors: "Mentors"
};

export function OpportunityDiscoveryPage() {
  const { category = "jobs" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { session } = useAuth();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [workMode, setWorkMode] = useState<string>("all");
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    return DEMO_OPPORTUNITIES.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (workMode !== "all" && item.workMode.toLowerCase() !== workMode) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        const hay = `${item.title} ${item.organization} ${item.location} ${item.skills.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, workMode, query]);

  function handleProtectedAction(item: OpportunityItem) {
    if (!session) {
      navigate("/auth?mode=login");
      return;
    }
    setSavedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id]
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {CATEGORY_LABELS[category] ?? "Opportunities"}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Showing demonstration fixtures. Verified employer and institutional listings appear here as
          they are published.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title, skill, organization, or city..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <select
            value={workMode}
            onChange={(e) => setWorkMode(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="all">All Work Modes</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="onsite">Onsite</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            No matching listings found. Try clearing your filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isSaved = savedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                      Demo Listing
                    </span>
                    <button
                      type="button"
                      onClick={() => handleProtectedAction(item)}
                      aria-label="Save opportunity"
                      className={`rounded-lg p-1.5 ${
                        isSaved ? "text-[#1E40AF]" : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {item.organization}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {item.location} • {item.workMode} •{" "}
                    <span className="font-semibold text-[#0D9488]">{item.compensation}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.skills.map((s) => (
                      <span
                        key={s}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                  <span className="text-[11px] text-slate-500">Deadline: {item.deadline}</span>
                  <button
                    type="button"
                    onClick={() => handleProtectedAction(item)}
                    className="rounded-lg bg-[#1E40AF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    {session ? "Apply" : "Sign in to Apply"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
