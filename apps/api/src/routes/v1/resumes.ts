import { Router } from "express";
import { z } from "zod";
import { authenticateUser } from "../../middleware/rbac.js";
import { AppError, sendSuccess } from "../../utils/http.js";

export const resumesRouter = Router();

const createResumeSchema = z.object({
  title: z.string().trim().min(2).max(120),
  templateId: z.string().trim().max(50).default("ats-classic"),
  content: z.record(z.string(), z.unknown()).default({}),
  isPrimary: z.boolean().optional()
});

const atsAnalyzeSchema = z.object({
  fullName: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  summary: z.string().optional(),
  skills: z.array(z.string()).default([]),
  educationCount: z.number().int().min(0).default(0),
  projectsCount: z.number().int().min(0).default(0),
  experienceCount: z.number().int().min(0).default(0)
});

const jdMatchSchema = z.object({
  jobDescription: z.string().trim().min(20).max(15000),
  resumeSkills: z.array(z.string()).default([])
});

resumesRouter.get("/", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("resumes")
      .select("*")
      .eq("student_id", req.authUser!.userId)
      .order("updated_at", { ascending: false });
    if (error) throw new AppError(400, "RESUME_LIST_FAILED", "Unable to load resumes.");
    sendSuccess(res, { resumes: data ?? [] });
  } catch (err) {
    next(err);
  }
});

resumesRouter.post("/", authenticateUser, async (req, res, next) => {
  try {
    const parsed = createResumeSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid resume payload.", parsed.error.flatten());
    }
    const supabase = req.supabase!;
    const userId = req.authUser!.userId;

    if (parsed.data.isPrimary) {
      await supabase.from("resumes").update({ is_primary: false }).eq("student_id", userId);
    }

    const { data, error } = await supabase
      .from("resumes")
      .insert({
        student_id: userId,
        title: parsed.data.title,
        template_id: parsed.data.templateId,
        structured_data: parsed.data.content,
        is_primary: Boolean(parsed.data.isPrimary)
      })
      .select("*")
      .single();

    if (error) throw new AppError(400, "RESUME_CREATE_FAILED", "Unable to save resume.");

    await supabase.from("resume_versions").insert({
      resume_id: data.id,
      student_id: userId,
      version_number: 1,
      title: data.title,
      template_id: data.template_id,
      structured_data: data.structured_data
    });

    sendSuccess(res, { resume: data }, 201);
  } catch (err) {
    next(err);
  }
});

resumesRouter.patch("/:id", authenticateUser, async (req, res, next) => {
  try {
    const title = String(req.body?.title ?? "").trim();
    if (title.length < 2 || title.length > 120) {
      throw new AppError(400, "VALIDATION_ERROR", "Title must be between 2 and 120 characters.");
    }
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("resumes")
      .update({ title, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .eq("student_id", req.authUser!.userId)
      .select("*")
      .single();
    if (error) throw new AppError(400, "RESUME_RENAME_FAILED", "Unable to rename resume.");
    sendSuccess(res, { resume: data });
  } catch (err) {
    next(err);
  }
});

resumesRouter.post("/:id/duplicate", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.authUser!.userId;
    const { data: orig, error: fetchErr } = await supabase
      .from("resumes")
      .select("*")
      .eq("id", req.params.id)
      .eq("student_id", userId)
      .single();
    if (fetchErr || !orig) throw new AppError(404, "NOT_FOUND", "Resume not found.");

    const { data: copy, error: insErr } = await supabase
      .from("resumes")
      .insert({
        student_id: userId,
        title: `${orig.title} (Copy)`,
        template_id: orig.template_id,
        structured_data: orig.structured_data,
        is_primary: false
      })
      .select("*")
      .single();
    if (insErr) throw new AppError(400, "RESUME_DUPLICATE_FAILED", "Unable to duplicate resume.");
    sendSuccess(res, { resume: copy }, 201);
  } catch (err) {
    next(err);
  }
});

resumesRouter.post("/:id/set-primary", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.authUser!.userId;
    await supabase.from("resumes").update({ is_primary: false }).eq("student_id", userId);
    const { data, error } = await supabase
      .from("resumes")
      .update({ is_primary: true, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .eq("student_id", userId)
      .select("*")
      .single();
    if (error) throw new AppError(400, "SET_PRIMARY_FAILED", "Unable to set primary resume.");
    sendSuccess(res, { resume: data });
  } catch (err) {
    next(err);
  }
});

resumesRouter.get("/:id/versions", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("resume_versions")
      .select("*")
      .eq("resume_id", req.params.id)
      .eq("student_id", req.authUser!.userId)
      .order("version_number", { ascending: false });
    if (error) throw new AppError(400, "VERSIONS_LIST_FAILED", "Unable to load version history.");
    sendSuccess(res, { versions: data ?? [] });
  } catch (err) {
    next(err);
  }
});

resumesRouter.post("/:id/versions/:versionId/restore", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const userId = req.authUser!.userId;
    const { data: ver, error: verErr } = await supabase
      .from("resume_versions")
      .select("*")
      .eq("id", req.params.versionId)
      .eq("resume_id", req.params.id)
      .eq("student_id", userId)
      .single();
    if (verErr || !ver) throw new AppError(404, "NOT_FOUND", "Version not found.");

    const { data: updated, error: updErr } = await supabase
      .from("resumes")
      .update({
        title: ver.title,
        template_id: ver.template_id,
        structured_data: ver.structured_data,
        updated_at: new Date().toISOString()
      })
      .eq("id", req.params.id)
      .eq("student_id", userId)
      .select("*")
      .single();
    if (updErr) throw new AppError(400, "RESTORE_FAILED", "Unable to restore version.");
    sendSuccess(res, { resume: updated });
  } catch (err) {
    next(err);
  }
});

resumesRouter.delete("/:id", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { error } = await supabase
      .from("resumes")
      .delete()
      .eq("id", req.params.id)
      .eq("student_id", req.authUser!.userId);
    if (error) throw new AppError(400, "RESUME_DELETE_FAILED", "Unable to delete resume.");
    sendSuccess(res, { deleted: true });
  } catch (err) {
    next(err);
  }
});

resumesRouter.post("/ats-analyze", authenticateUser, (req, res, next) => {
  const parsed = atsAnalyzeSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    next(new AppError(400, "VALIDATION_ERROR", "Invalid ATS analysis payload."));
    return;
  }
  const d = parsed.data;
  const contactScore = (d.fullName ? 7 : 0) + (d.email ? 7 : 0) + (d.phone ? 6 : 0); // max 20
  const summaryScore = d.summary && d.summary.trim().length >= 40 ? 15 : d.summary ? 8 : 0; // max 15
  const skillsScore = Math.min(25, d.skills.length * 4); // max 25
  const educationScore = d.educationCount > 0 ? 15 : 0; // max 15
  const projectsScore = Math.min(15, d.projectsCount * 7.5); // max 15
  const experienceScore = d.experienceCount > 0 ? 10 : 0; // max 10

  const totalScore = Math.round(
    contactScore + summaryScore + skillsScore + educationScore + projectsScore + experienceScore
  );

  const suggestions: string[] = [];
  if (contactScore < 20) suggestions.push("Include full name, verified email, and 10-digit mobile number.");
  if (summaryScore < 15) suggestions.push("Add a concise 2-3 sentence professional summary (40+ characters).");
  if (d.skills.length < 6) suggestions.push("List at least 6 relevant technical/domain skills.");
  if (d.projectsCount === 0) suggestions.push("Add at least 1-2 projects with measurable outcomes.");
  if (d.experienceCount === 0) suggestions.push("Add internships or practical experience if available.");

  sendSuccess(res, {
    score: totalScore,
    formula: "Contact (20) + Summary (15) + Skills (25) + Education (15) + Projects (15) + Experience (10)",
    breakdown: {
      contact: contactScore,
      summary: summaryScore,
      skills: skillsScore,
      education: educationScore,
      projects: projectsScore,
      experience: experienceScore
    },
    suggestions
  });
});

resumesRouter.post("/jd-match", authenticateUser, (req, res, next) => {
  const parsed = jdMatchSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    next(new AppError(400, "VALIDATION_ERROR", "Please paste a job description (min 20 characters)."));
    return;
  }
  const jdLower = parsed.data.jobDescription.toLowerCase();
  const CANONICAL_ALIASES: Record<string, string> = {
    powerbi: "Power BI",
    "power bi": "Power BI",
    "react.js": "React",
    reactjs: "React",
    react: "React",
    ml: "Machine Learning",
    "machine learning": "Machine Learning",
    "node.js": "Node.js",
    nodejs: "Node.js",
    "next.js": "Next.js",
    nextjs: "Next.js"
  };

  const normalizeSkill = (s: string) => {
    const trimmed = s.trim();
    return CANONICAL_ALIASES[trimmed.toLowerCase()] ?? trimmed;
  };

  const userSkills = parsed.data.resumeSkills.map(normalizeSkill).filter(Boolean);

  const COMMON_KEYWORDS = [
    "Python", "SQL", "MySQL", "PostgreSQL", "TypeScript", "JavaScript", "Java",
    "C", "C++", "C#", ".NET", "React", "Node.js", "Next.js", "Excel",
    "Power BI", "Tableau", "Machine Learning", "Data Analysis", "Docker",
    "AWS", "Git", "Communication", "Problem Solving"
  ];

  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const hasToken = (text: string, token: string) =>
    new RegExp(`(?:^|[\\s,;/()])${escapeRegExp(token)}(?=$|[\\s,;/().])`, "i").test(text);

  const jdKeywords = Array.from(
    new Set(
      COMMON_KEYWORDS.filter((k) => hasToken(parsed.data.jobDescription, k) || (k === "Power BI" && hasToken(parsed.data.jobDescription, "PowerBI")) || (k === "Machine Learning" && hasToken(parsed.data.jobDescription, "ML")) || (k === "React" && hasToken(parsed.data.jobDescription, "React.js")))
    )
  );
  const userLower = new Set(userSkills.map((s) => s.toLowerCase()));
  const matchingSkills = jdKeywords.filter((k) => userLower.has(k.toLowerCase()));
  const missingSkills = jdKeywords.filter((k) => !userLower.has(k.toLowerCase()));
  const coverage = jdKeywords.length > 0 ? Math.round((matchingSkills.length / jdKeywords.length) * 100) : 0;

  sendSuccess(res, {
    jdKeywordsCount: jdKeywords.length,
    matchingSkills,
    missingSkills,
    keywordCoveragePercent: coverage
  });
});
