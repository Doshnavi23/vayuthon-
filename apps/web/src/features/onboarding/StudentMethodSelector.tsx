import { useState, type ChangeEvent } from "react";
import { Briefcase, FileText, PenLine, Sparkles, Upload } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:4000/api/v1";

export interface ExtractedResumeData {
  fileName: string;
  isScanned: boolean;
  parseTimeMs: number;
  extracted: {
    fullName: string | null;
    email: string | null;
    phone: string | null;
    linkedinUrl: string | null;
    githubUrl: string | null;
    qualification: string | null;
    graduationYear: number | null;
    technicalSkills: string[];
    softSkills: string[];
    languages: string[];
    projects: Array<{ title: string; description: string }>;
    internships: Array<{ role: string; organization: string }>;
    certifications: Array<{ name: string }>;
    achievements: string[];
  };
}

interface StudentMethodSelectorProps {
  onSelectManual: () => void;
  onResumeExtracted: (data: ExtractedResumeData) => void;
}

export function StudentMethodSelector({
  onSelectManual,
  onResumeExtracted
}: StudentMethodSelectorProps) {
  const [uploading, setUploading] = useState(false);
  const [stage, setStage] = useState<string | null>(null);
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function handleFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!consent) {
      setError("Please confirm consent to parse your resume before uploading.");
      return;
    }

    setError(null);
    setUploading(true);
    setStage("Uploading your resume...");

    try {
      const supabase = getSupabaseBrowserClient();
      const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;

      const formData = new FormData();
      formData.append("file", file);

      setStage("Reading your education details & identifying skills...");
      const res = await fetch(`${API_BASE_URL}/auth/resume/parse`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: ExtractedResumeData;
        error?: { message?: string };
      };
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json.error?.message ?? "Failed to parse resume.");
      }

      setStage("Preparing your profile...");
      onResumeExtracted(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to parse resume.");
    } finally {
      setUploading(false);
      setStage(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Let&apos;s build your career profile
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Choose how you would like to get started.
        </p>

        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {error}
          </div>
        )}

        {stage && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs font-medium text-[#1E40AF]">
            {stage}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Card 1: Upload Resume */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1E40AF] bg-blue-50/30 p-5 dark:bg-blue-950/20">
            <div>
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-[#1E40AF]/10 p-2.5 text-[#1E40AF]">
                  <FileText className="h-5 w-5" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1E40AF] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                  <Sparkles className="h-3 w-3" />
                  Recommended
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Upload Your Resume
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                Upload PDF or DOCX. Extract education, skills, and contact details automatically.
              </p>

              <label className="mt-3 flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>I consent to extract profile fields from my resume.</span>
              </label>
            </div>

            <label className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E40AF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Processing..." : "Upload PDF / DOCX"}
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                disabled={uploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Card 2: Import LinkedIn */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
            <div>
              <div className="w-fit rounded-xl bg-[#0D9488]/10 p-2.5 text-[#0D9488]">
                <Briefcase className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Import LinkedIn Profile
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                Upload your exported LinkedIn Profile PDF to auto-fill your profile safely without
                sharing passwords.
              </p>
            </div>

            <label className="mt-4 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0D9488] px-4 py-2.5 text-xs font-semibold text-[#0D9488] hover:bg-teal-50 dark:hover:bg-teal-950/40">
              <Upload className="h-3.5 w-3.5" />
              Upload LinkedIn PDF
              <input
                type="file"
                accept=".pdf,application/pdf"
                disabled={uploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* Card 3: Build Manually */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950">
            <div>
              <div className="w-fit rounded-xl bg-slate-100 p-2.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <PenLine className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                Build My Profile Manually
              </h2>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                Use our guided builder with India state/district/college dropdowns and smart
                suggestions.
              </p>
            </div>

            <button
              type="button"
              onClick={onSelectManual}
              className="mt-4 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Start Guided Builder
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
