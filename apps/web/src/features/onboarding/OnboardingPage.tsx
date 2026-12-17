import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  Landmark,
  Users
} from "lucide-react";
import { BRANCHES_BY_QUALIFICATION, QUALIFICATIONS } from "@yuva-bharath/shared";
import { SearchableSelect, type SelectOption } from "../../components/ui/SearchableSelect";
import { useAuth } from "../../context/AuthContext";
import { StudentMethodSelector, type ExtractedResumeData } from "./StudentMethodSelector";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:4000/api/v1";

type PublicRole = "student" | "recruiter" | "organizer" | "college" | "mentor";

const ROLE_CARDS: Array<{
  role: PublicRole;
  title: string;
  description: string;
  icon: typeof GraduationCap;
}> = [
  { role: "student", title: "Student / Talent", description: "Build your AI Career Digital Twin and apply to opportunities.", icon: GraduationCap },
  { role: "recruiter", title: "Recruiter / Business", description: "Post verified jobs and internships and discover talent.", icon: Briefcase },
  { role: "organizer", title: "Competition Organizer", description: "Host hackathons and national innovation challenges.", icon: Award },
  { role: "college", title: "College / Institution", description: "Track campus readiness and student skill verification.", icon: Building2 },
  { role: "mentor", title: "Mentor", description: "Guide students with career mentorship and portfolio reviews.", icon: Users }
];

const CAREER_GOAL_OPTIONS = [
  "IT and Software Jobs",
  "Internships",
  "Government Exams",
  "Higher Education",
  "Entrepreneurship",
  "Hackathons & Competitions",
  "Skill Development",
  "Mentorship"
];

function normalizeQualification(q: string): string {
  const clean = q.replace(/\./g, "").trim().toUpperCase();
  if (clean === "BTECH") return "B.Tech";
  if (clean === "BE") return "B.E.";
  if (clean === "MTECH") return "M.Tech";
  if (clean === "BSC") return "B.Sc";
  if (clean === "MSC") return "M.Sc";
  return q;
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { me, supabaseUser, apiFetch, refreshMe } = useAuth();

  const intendedRole = localStorage.getItem("yb_intended_role") as PublicRole | null;
  const [selectedRole, setSelectedRole] = useState<PublicRole | null>(
    me?.profileExists && ["student", "recruiter", "organizer", "college", "mentor"].includes(me.user.role)
      ? (me.user.role as PublicRole)
      : intendedRole
  );

  // 4-Step Student Flow: 1=Basic Details, 2=Professional Profile Method, 3=Review, 4=Career Goals
  const [studentStep, setStudentStep] = useState(1);

  // Live Location & Institution States
  const [stateOptions, setStateOptions] = useState<SelectOption[]>([]);
  const [resDistrictOptions, setResDistrictOptions] = useState<SelectOption[]>([]);
  const [instDistrictOptions, setInstDistrictOptions] = useState<SelectOption[]>([]);
  const [collegeOptions, setCollegeOptions] = useState<SelectOption[]>([]);
  const collegeAbortRef = useRef<AbortController | null>(null);

  // Step 1 — Basic Details
  const [fullName, setFullName] = useState(
    me?.user.fullName ?? (supabaseUser?.user_metadata?.full_name as string) ?? ""
  );
  const [phone, setPhone] = useState((me?.profile?.phone as string | undefined) ?? "");
  const [resState, setResState] = useState((me?.profile?.state_code as string | undefined) ?? "");
  const [resDistrict, setResDistrict] = useState((me?.profile?.district_code as string | undefined) ?? "");
  const [city, setCity] = useState("");
  const [eduStatus, setEduStatus] = useState("Enrolled");
  const [qualification, setQualification] = useState("");
  const [isLateralEntry, setIsLateralEntry] = useState(false);
  const [instState, setInstState] = useState("");
  const [instDistrict, setInstDistrict] = useState("");
  const [collegeName, setCollegeName] = useState("");
  const [department, setDepartment] = useState("");
  const [graduationYear, setGraduationYear] = useState("");

  // Step 2 & 3 — Professional Profile & Review
  const [extractionBanner, setExtractionBanner] = useState<string | null>(null);
  const [technicalSkills, setTechnicalSkills] = useState("");
  const [softSkills, setSoftSkills] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [extractedProjects, setExtractedProjects] = useState<Array<{ title: string; description: string }>>([]);
  const [extractedInternships, setExtractedInternships] = useState<Array<{ role: string; organization: string }>>([]);
  const [extractedCerts, setExtractedCerts] = useState<Array<{ name: string }>>([]);
  const [extractedAchievements, setExtractedAchievements] = useState<string[]>([]);
  const [extractedLanguages, setExtractedLanguages] = useState<string[]>([]);

  // Step 4 — Career Goals
  const [careerInterests, setCareerInterests] = useState<string[]>(
    (me?.studentProfile?.career_interests as string[] | undefined) ?? []
  );
  const [targetRole, setTargetRole] = useState("");
  const [preferredWorkLocation, setPreferredWorkLocation] = useState("");
  const [workMode, setWorkMode] = useState<"remote" | "hybrid" | "onsite" | "flexible">("hybrid");

  // Org / Mentor
  const [orgName, setOrgName] = useState("");
  const [officialEmail, setOfficialEmail] = useState(supabaseUser?.email ?? "");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [expertise, setExpertise] = useState("");
  const [experienceYears, setExperienceYears] = useState("3");
  const [designation, setDesignation] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Load States once
  useEffect(() => {
    fetch(`${API_BASE_URL}/locations/states`)
      .then((r) => r.json())
      .then((j) => {
        const list = (j.data?.states ?? []) as Array<{ code: string; name: string }>;
        setStateOptions(list.map((s) => ({ value: s.code, label: s.name, sublabel: s.code })));
      })
      .catch(() => {});
  }, []);

  // Load Residential Districts
  useEffect(() => {
    if (!resState) {
      setResDistrictOptions([]);
      return;
    }
    fetch(`${API_BASE_URL}/locations/districts?state=${encodeURIComponent(resState)}`)
      .then((r) => r.json())
      .then((j) => {
        const list = (j.data?.districts ?? []) as string[];
        setResDistrictOptions(list.map((d) => ({ value: d, label: d })));
      })
      .catch(() => {});
  }, [resState]);

  // Load Institution Districts
  useEffect(() => {
    if (!instState) {
      setInstDistrictOptions([]);
      return;
    }
    fetch(`${API_BASE_URL}/locations/districts?state=${encodeURIComponent(instState)}`)
      .then((r) => r.json())
      .then((j) => {
        const list = (j.data?.districts ?? []) as string[];
        setInstDistrictOptions(list.map((d) => ({ value: d, label: d })));
      })
      .catch(() => {});
  }, [instState]);

  // Load Institutions (debounced 250ms + AbortController)
  useEffect(() => {
    if (!instState) {
      setCollegeOptions([]);
      return;
    }
    const timer = setTimeout(() => {
      collegeAbortRef.current?.abort();
      const ctrl = new AbortController();
      collegeAbortRef.current = ctrl;

      const params = new URLSearchParams({ state: instState, limit: "20" });
      if (instDistrict) params.set("district", instDistrict);

      fetch(`${API_BASE_URL}/locations/institutions?${params.toString()}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((j) => {
          const items = (j.data?.items ?? []) as Array<{
            official_identifier: string;
            name: string;
            district_name: string;
          }>;
          setCollegeOptions(
            items.map((c) => ({
              value: c.name,
              label: c.name,
              sublabel: `${c.official_identifier} • ${c.district_name}`
            }))
          );
        })
        .catch(() => {});
    }, 250);

    return () => clearTimeout(timer);
  }, [instState, instDistrict]);

  const branchOptions = useMemo(() => {
    const norm = normalizeQualification(qualification);
    const list = BRANCHES_BY_QUALIFICATION[norm] ?? [];
    return list.map((b: string) => ({ value: b, label: b }));
  }, [qualification]);

  function validateBasicDetails(): boolean {
    const errs: Record<string, string> = {};
    if (fullName.trim().length < 2) errs.fullName = "Please enter your full name.";
    if (!/^[6-9]\d{9}$/.test(phone.trim())) errs.phone = "Please enter a valid 10-digit Indian mobile number.";
    if (!resState) errs.resState = "Please select your state.";
    if (!resDistrict) errs.resDistrict = "Please select your district.";
    if (!qualification) errs.qualification = "Please select your qualification.";
    if (!instState) errs.instState = "Please select your institution state.";
    if (!instDistrict) errs.instDistrict = "Please select your institution district.";
    if (!collegeName) errs.collegeName = "Please select your college.";
    if (!graduationYear) errs.graduationYear = "Please enter your expected graduation year.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSaveBasicDetails() {
    if (!validateBasicDetails()) return;
    setError(null);
    setSaving(true);
    setSaveStatus("Saving...");
    try {
      await apiFetch("/auth/onboarding/student", {
        method: "POST",
        body: JSON.stringify({
          step: 2,
          completed: false,
          fullName: fullName.trim(),
          phone: phone.trim(),
          stateCode: resState,
          districtCode: resDistrict,
          city: city.trim() || null,
          qualification,
          degree: qualification,
          department: department || null,
          collegeName,
          academicYear: isLateralEntry ? "Lateral Entry" : null,
          graduationYear: Number(graduationYear)
        })
      });
      setSaveStatus("Saved");
      setStudentStep(2);
    } catch (err) {
      setSaveStatus(null);
      setError(err instanceof Error ? err.message : "Failed to save basic details.");
    } finally {
      setSaving(false);
    }
  }

  function handleResumeExtracted(data: ExtractedResumeData) {
    const ext = data.extracted;
    if (ext.technicalSkills.length > 0 && !technicalSkills) {
      setTechnicalSkills(ext.technicalSkills.join(", "));
    }
    if (ext.softSkills.length > 0 && !softSkills) {
      setSoftSkills(ext.softSkills.join(", "));
    }
    if (ext.linkedinUrl && !linkedinUrl) setLinkedinUrl(ext.linkedinUrl);
    if (ext.githubUrl && !githubUrl) setGithubUrl(ext.githubUrl);
    if (ext.projects?.length) setExtractedProjects(ext.projects);
    if (ext.internships?.length) setExtractedInternships(ext.internships);
    if (ext.certifications?.length) setExtractedCerts(ext.certifications);
    if (ext.achievements?.length) setExtractedAchievements(ext.achievements);
    if (ext.languages?.length) setExtractedLanguages(ext.languages);

    setExtractionBanner(
      data.isScanned
        ? `Uploaded "${data.fileName}" (${data.parseTimeMs}ms). Scanned PDF detected; please enter details manually.`
        : `Extracted skills and links from "${data.fileName}" in ${data.parseTimeMs}ms. Review below before continuing.`
    );
    setStudentStep(3);
  }

  async function handleCompleteCareerGoals() {
    if (careerInterests.length === 0) {
      setFieldErrors({ careerInterests: "Select at least one career goal." });
      return;
    }
    setError(null);
    setSaving(true);
    setSaveStatus("Saving...");
    try {
      await apiFetch("/auth/onboarding/student", {
        method: "POST",
        body: JSON.stringify({
          step: 4,
          completed: true,
          careerInterests,
          targetRoles: targetRole.trim() ? [targetRole.trim()] : [],
          preferredWorkLocation: preferredWorkLocation.trim() || null,
          workMode,
          technicalSkills: technicalSkills.split(",").map((s) => s.trim()).filter(Boolean),
          softSkills: softSkills.split(",").map((s) => s.trim()).filter(Boolean),
          linkedinUrl: linkedinUrl.trim() || null,
          githubUrl: githubUrl.trim() || null,
          portfolioUrl: portfolioUrl.trim() || null,
          projects: extractedProjects,
          internships: extractedInternships,
          certifications: extractedCerts,
          achievements: extractedAchievements,
          languages: extractedLanguages
        })
      });
      await refreshMe();
      navigate("/portal/student", { replace: true });
    } catch (err) {
      setSaveStatus(null);
      setError(err instanceof Error ? err.message : "Failed to complete onboarding.");
    } finally {
      setSaving(false);
    }
  }

  async function handleOrgOrMentorSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedRole || selectedRole === "student") return;
    setError(null);
    setSaving(true);
    try {
      if (selectedRole === "mentor") {
        await apiFetch("/auth/onboarding/mentor", {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim() || "Mentor",
            expertise: expertise.split(",").map((s) => s.trim()).filter(Boolean),
            experienceYears: Number(experienceYears) || 0,
            currentDesignation: designation.trim(),
            organizationName: orgName.trim(),
            linkedinUrl: linkedinUrl.trim() || null
          })
        });
      } else {
        await apiFetch("/auth/onboarding/organization", {
          method: "POST",
          body: JSON.stringify({
            role: selectedRole,
            fullName: fullName.trim() || "Representative",
            organizationName: orgName.trim(),
            officialEmail: officialEmail.trim(),
            websiteUrl: websiteUrl.trim() || null
          })
        });
      }
      await refreshMe();
      navigate(`/portal/${selectedRole}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit onboarding.");
    } finally {
      setSaving(false);
    }
  }

  if (!selectedRole) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1E40AF]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Select Your Account Type</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
            Choose your role once to continue onboarding.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.role}
                  type="button"
                  onClick={() => {
                    localStorage.setItem("yb_intended_role", card.role);
                    setSelectedRole(card.role);
                  }}
                  className="flex flex-col items-start rounded-2xl border border-slate-200 bg-slate-50/60 p-5 text-left transition hover:border-[#1E40AF] dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="rounded-xl bg-[#1E40AF]/10 p-2.5 text-[#1E40AF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">{card.title}</h2>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{card.description}</p>
                </button>
              );
            })}
          </div>
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
            <Landmark className="h-4 w-4 shrink-0 text-[#0D9488]" />
            <span>Government and Admin accounts are restricted and provisioned internally.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#1E40AF]">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
        {saveStatus && <span className="text-xs font-medium text-[#0D9488]">{saveStatus}</span>}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
            {selectedRole} onboarding
          </p>
          <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {selectedRole === "student"
              ? studentStep === 1
                ? "Step 1 of 4 — Basic Details"
                : studentStep === 2
                ? "Step 2 of 4 — Professional Profile"
                : studentStep === 3
                ? "Step 3 of 4 — Review & Confirm"
                : "Step 4 of 4 — Career Goals"
              : "Complete your profile"}
          </h1>
        </div>

        {extractionBanner && (
          <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs font-medium text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200">
            {extractionBanner}
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {selectedRole === "student" ? (
          <div className="mt-6 space-y-5">
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((s) => (
                <div
                  key={s}
                  className={`h-2 flex-1 rounded-full ${
                    s <= studentStep ? "bg-[#1E40AF]" : "bg-slate-200 dark:bg-slate-800"
                  }`}
                />
              ))}
            </div>

            {studentStep === 1 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">
                    Full Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  {fieldErrors.fullName && <p className="mt-1 text-xs text-rose-600">{fieldErrors.fullName}</p>}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Verified Email <span className="text-rose-600">*</span>
                  </label>
                  <input
                    disabled
                    value={supabaseUser?.email ?? me?.user.email ?? ""}
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    10-Digit Mobile Number <span className="text-rose-600">*</span>
                  </label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    maxLength={10}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  {fieldErrors.phone && <p className="mt-1 text-xs text-rose-600">{fieldErrors.phone}</p>}
                </div>

                <SearchableSelect
                  id="res-state"
                  label="Residential State"
                  required
                  value={resState}
                  onChange={(val) => {
                    setResState(val);
                    setResDistrict("");
                  }}
                  options={stateOptions}
                  placeholder="Select state..."
                  error={fieldErrors.resState}
                />

                <SearchableSelect
                  id="res-district"
                  label="Residential District"
                  required
                  value={resDistrict}
                  onChange={setResDistrict}
                  options={resDistrictOptions}
                  disabled={!resState}
                  placeholder={resState ? "Select district..." : "Select state first"}
                  error={fieldErrors.resDistrict}
                />

                <div>
                  <label className="mb-1 block text-xs font-medium">City / Town</label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Education Status <span className="text-rose-600">*</span>
                  </label>
                  <select
                    value={eduStatus}
                    onChange={(e) => setEduStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="Enrolled">Currently Enrolled</option>
                    <option value="Graduated">Graduated</option>
                    <option value="Independent">Independent Learner</option>
                  </select>
                </div>

                <SearchableSelect
                  id="qualification"
                  label="Qualification"
                  required
                  value={qualification}
                  onChange={(val) => {
                    setQualification(val);
                    setDepartment("");
                  }}
                  options={QUALIFICATIONS.map((q) => ({ value: q, label: q }))}
                  placeholder="Select qualification..."
                  error={fieldErrors.qualification}
                />

                <SearchableSelect
                  id="branch-select"
                  label="Branch / Specialization"
                  value={department}
                  onChange={setDepartment}
                  options={branchOptions}
                  allowOther
                  otherLabel="Other / Branch Not Listed"
                  placeholder="Select branch..."
                />

                <SearchableSelect
                  id="inst-state"
                  label="Institution State"
                  required
                  value={instState}
                  onChange={(val) => {
                    setInstState(val);
                    setInstDistrict("");
                    setCollegeName("");
                  }}
                  options={stateOptions}
                  placeholder="Select institution state..."
                  error={fieldErrors.instState}
                />

                <SearchableSelect
                  id="inst-district"
                  label="Institution District"
                  required
                  value={instDistrict}
                  onChange={(val) => {
                    setInstDistrict(val);
                    setCollegeName("");
                  }}
                  options={instDistrictOptions}
                  disabled={!instState}
                  placeholder={instState ? "Select district..." : "Select state first"}
                  error={fieldErrors.instDistrict}
                />

                <div className="sm:col-span-2">
                  <SearchableSelect
                    id="college-select"
                    label="College / University"
                    required
                    value={collegeName}
                    onChange={setCollegeName}
                    options={collegeOptions}
                    allowOther
                    otherLabel="Other / Institution Not Listed"
                    placeholder="Search college..."
                    error={fieldErrors.collegeName}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium">
                    Expected Graduation Year <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="number"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="2027"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  {fieldErrors.graduationYear && (
                    <p className="mt-1 text-xs text-rose-600">{fieldErrors.graduationYear}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-5">
                  <input
                    id="lateral-entry"
                    type="checkbox"
                    checked={isLateralEntry}
                    onChange={(e) => setIsLateralEntry(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <label htmlFor="lateral-entry" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Diploma Lateral Entry Student
                  </label>
                </div>
              </div>
            )}

            {studentStep === 2 && (
              <StudentMethodSelector
                onSelectManual={() => setStudentStep(3)}
                onResumeExtracted={handleResumeExtracted}
              />
            )}

            {studentStep === 3 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Technical Skills</label>
                  <input
                    value={technicalSkills}
                    onChange={(e) => setTechnicalSkills(e.target.value)}
                    placeholder="TypeScript, Python, SQL"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Soft Skills</label>
                  <input
                    value={softSkills}
                    onChange={(e) => setSoftSkills(e.target.value)}
                    placeholder="Communication, Leadership"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">LinkedIn URL</label>
                  <input
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">GitHub URL</label>
                  <input
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium">Portfolio URL</label>
                  <input
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            )}

            {studentStep === 4 && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Select your career goals <span className="text-rose-600">*</span>
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {CAREER_GOAL_OPTIONS.map((item) => {
                    const active = careerInterests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setCareerInterests((prev) =>
                            prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                          )
                        }
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                          active
                            ? "border-[#1E40AF] bg-blue-50 text-[#1E40AF] dark:border-teal-400 dark:bg-teal-950/40 dark:text-teal-200"
                            : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                        }`}
                      >
                        <span>{item}</span>
                        {active && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {fieldErrors.careerInterests && (
                  <p className="text-xs text-rose-600">{fieldErrors.careerInterests}</p>
                )}

                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium">Target Role</label>
                    <input
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="Software Engineer"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Preferred Location</label>
                    <input
                      value={preferredWorkLocation}
                      onChange={(e) => setPreferredWorkLocation(e.target.value)}
                      placeholder="Bengaluru / Remote"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Work Mode</label>
                    <select
                      value={workMode}
                      onChange={(e) => setWorkMode(e.target.value as "remote" | "hybrid" | "onsite" | "flexible")}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="hybrid">Hybrid</option>
                      <option value="remote">Remote</option>
                      <option value="onsite">Onsite</option>
                      <option value="flexible">Flexible</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <button
                type="button"
                disabled={studentStep === 1 || saving}
                onClick={() => setStudentStep((s) => Math.max(1, s - 1))}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
              >
                Previous
              </button>

              {studentStep === 1 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveBasicDetails}
                  className="rounded-xl bg-[#1E40AF] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save & Continue"}
                </button>
              )}

              {studentStep === 3 && (
                <button
                  type="button"
                  onClick={() => setStudentStep(4)}
                  className="rounded-xl bg-[#1E40AF] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
                >
                  Continue to Career Goals
                </button>
              )}

              {studentStep === 4 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleCompleteCareerGoals}
                  className="rounded-xl bg-[#0D9488] px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {saving ? "Completing..." : "Complete & Go to Dashboard"}
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleOrgOrMentorSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">
                  {selectedRole === "mentor" ? "Professional Name" : "Representative Name"} <span className="text-rose-600">*</span>
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium">Organization / Institution Name <span className="text-rose-600">*</span></label>
                <input
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              {selectedRole === "mentor" ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Designation <span className="text-rose-600">*</span></label>
                    <input
                      required
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Years of Experience <span className="text-rose-600">*</span></label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-medium">Expertise <span className="text-rose-600">*</span></label>
                    <input
                      required
                      value={expertise}
                      onChange={(e) => setExpertise(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Official Email <span className="text-rose-600">*</span></label>
                    <input
                      type="email"
                      required
                      value={officialEmail}
                      onChange={(e) => setOfficialEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">Website URL</label>
                    <input
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </>
              )}
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-[#1E40AF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? "Submitting..." : "Submit Verification Request"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
