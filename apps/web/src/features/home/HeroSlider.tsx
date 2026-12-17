import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Search, Sparkles } from "lucide-react";

interface Slide {
  id: number;
  badge: string;
  headline: string;
  description: string;
  primaryCta: { label: string; to: string };
  secondaryCta?: { label: string; to: string };
  bgClass: string;
  image: string;
}

const SLIDES: Slide[] = [
  {
    id: 1,
    badge: "National Career Ecosystem",
    headline: "Your Potential. India's Opportunities.",
    description: "Connecting talent, skills and opportunities across India.",
    primaryCta: { label: "Explore Opportunities", to: "/opportunities/jobs" },
    secondaryCta: { label: "Build My Career", to: "/auth?mode=register" },
    bgClass: "bg-[#0B1535]",
    image: "/slides/slide-1.jpg"
  },
  {
    id: 2,
    badge: "AI Career Digital Twin",
    headline: "Discover Who You Can Become.",
    description: "Interactive skill radar, career pathways and what-if role compatibility.",
    primaryCta: { label: "Explore Career Digital Twin", to: "/portal/student" },
    bgClass: "bg-[#111D4A]",
    image: "/slides/slide-2.jpg"
  },
  {
    id: 3,
    badge: "Hackathons & Innovation",
    headline: "Compete. Innovate. Win.",
    description: "Form teams, submit projects, and earn verified certificates.",
    primaryCta: { label: "Explore Hackathons", to: "/opportunities/competitions" },
    secondaryCta: { label: "Host a Hackathon", to: "/auth?mode=register" },
    bgClass: "bg-[#0F2A4A]",
    image: "/slides/slide-3.jpg"
  },
  {
    id: 4,
    badge: "Jobs & Internships",
    headline: "Your Next Opportunity Starts Here.",
    description: "Discover verified roles and internships across India.",
    primaryCta: { label: "Find Jobs", to: "/opportunities/jobs" },
    secondaryCta: { label: "Explore Internships", to: "/opportunities/internships" },
    bgClass: "bg-[#0B1F3A]",
    image: "/slides/slide-4.jpg"
  },
  {
    id: 5,
    badge: "Intelligent Resume",
    headline: "One Resume. Smarter Applications.",
    description: "5 templates, ATS compatibility analysis, and job description matching.",
    primaryCta: { label: "Build My Resume", to: "/portal/student" },
    bgClass: "bg-[#13294B]",
    image: "/slides/slide-5.jpg"
  },
  {
    id: 6,
    badge: "AI Job Safety",
    headline: "Find Opportunities. Avoid Scams.",
    description: "Deterministic risk analysis for registration fees, OTP requests, and suspicious offers.",
    primaryCta: { label: "Check Job Safety", to: "/portal/student" },
    bgClass: "bg-[#0D2B3E]",
    image: "/slides/slide-6.jpg"
  },
  {
    id: 7,
    badge: "Mentorship",
    headline: "Learn From Those Who Have Been There.",
    description: "Connect with verified industry professionals for 1:1 guidance.",
    primaryCta: { label: "Find a Mentor", to: "/opportunities/mentors" },
    bgClass: "bg-[#0B2538]",
    image: "/slides/slide-7.jpg"
  }
];

export function HeroSlider() {
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused]);

  const slide = SLIDES[index];

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/opportunities/jobs?q=${encodeURIComponent(q)}` : "/opportunities/jobs");
  }

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`relative overflow-hidden rounded-3xl ${slide.bgClass} px-6 py-10 text-white shadow-md transition-colors duration-500 sm:px-10 sm:py-14`}
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-medium text-teal-200">
            <Sparkles className="h-3.5 w-3.5" />
            {slide.badge}
          </div>
          <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            {slide.headline}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-100/90 sm:text-base">
            {slide.description}
          </p>

          <form onSubmit={handleSearch} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search job title, skills, location, or category..."
                className="w-full rounded-2xl border border-white/15 bg-white px-4 py-3 pl-11 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0D9488] px-6 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
            >
              Search <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={slide.primaryCta.to}
              className="rounded-xl bg-[#3157D5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              {slide.primaryCta.label}
            </Link>
            {slide.secondaryCta && (
              <Link
                to={slide.secondaryCta.to}
                className="rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                {slide.secondaryCta.label}
              </Link>
            )}
          </div>
        </div>

        <div className="flex justify-center lg:col-span-5">
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-1.5 shadow-2xl backdrop-blur-sm transition-transform duration-700 hover:scale-[1.015]">
            <img
              key={slide.id}
              src={slide.image}
              alt={slide.badge}
              className="aspect-video w-full rounded-xl object-cover shadow-lg transition-opacity duration-500"
            />
          </div>
        </div>
      </div>

      {/* Slider Controls */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
        <div className="flex items-center gap-1.5">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all ${
                i === index ? "w-6 bg-[#F59E0B]" : "w-2 bg-white/30 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={paused ? "Play slider" : "Pause slider"}
            onClick={() => setPaused((p) => !p)}
            className="rounded-lg border border-white/20 p-1.5 text-white/80 hover:bg-white/10"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            aria-label="Previous slide"
            onClick={() => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length)}
            className="rounded-lg border border-white/20 p-1.5 text-white/80 hover:bg-white/10"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => setIndex((i) => (i + 1) % SLIDES.length)}
            className="rounded-lg border border-white/20 p-1.5 text-white/80 hover:bg-white/10"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
