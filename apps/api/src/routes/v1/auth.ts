import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { authenticateUser } from "../../middleware/rbac.js";
import { parseResumeBuffer } from "../../services/resumeParser.js";
import { AppError, sendSuccess } from "../../utils/http.js";

export const authRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

const PUBLIC_REGISTRATION_ROLES = [
  "student",
  "recruiter",
  "organizer",
  "college",
  "mentor"
] as const;

const syncProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  role: z.enum(PUBLIC_REGISTRATION_ROLES).optional(),
  preferredLanguage: z.string().trim().min(2).max(10).optional()
});

const studentOnboardingSchema = z.object({
  step: z.number().int().min(1).max(4).optional(),
  completed: z.boolean().optional(),
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  stateCode: z.string().trim().max(30).optional().nullable(),
  districtCode: z.string().trim().max(60).optional().nullable(),
  city: z.string().trim().max(80).optional().nullable(),
  preferredLanguage: z.string().trim().min(2).max(10).optional(),
  collegeName: z.string().trim().max(180).optional().nullable(),
  university: z.string().trim().max(180).optional().nullable(),
  qualification: z.string().trim().max(100).optional().nullable(),
  degree: z.string().trim().max(100).optional().nullable(),
  department: z.string().trim().max(120).optional().nullable(),
  academicYear: z.string().trim().max(40).optional().nullable(),
  semester: z.string().trim().max(40).optional().nullable(),
  graduationYear: z.number().int().min(1990).max(2040).optional().nullable(),
  cgpa: z.number().min(0).max(100).optional().nullable(),
  careerInterests: z.array(z.string().trim().max(60)).max(20).optional(),
  technicalSkills: z.array(z.string().trim().max(60)).max(40).optional(),
  softSkills: z.array(z.string().trim().max(60)).max(30).optional(),
  linkedinUrl: z.string().trim().max(250).optional().nullable(),
  githubUrl: z.string().trim().max(250).optional().nullable(),
  portfolioUrl: z.string().trim().max(250).optional().nullable(),
  targetRoles: z.array(z.string().trim().max(80)).max(15).optional(),
  preferredWorkLocation: z.string().trim().max(100).optional().nullable(),
  workMode: z.enum(["remote", "hybrid", "onsite", "flexible"]).optional().nullable(),
  headline: z.string().trim().max(180).optional().nullable(),
  summary: z.string().trim().max(1200).optional().nullable(),
  languages: z.array(z.string().trim().max(50)).max(20).optional(),
  educationHistory: z.array(z.record(z.string(), z.unknown())).max(15).optional(),
  projects: z.array(z.record(z.string(), z.unknown())).max(25).optional(),
  internships: z.array(z.record(z.string(), z.unknown())).max(20).optional(),
  certifications: z.array(z.record(z.string(), z.unknown())).max(25).optional(),
  achievements: z.array(z.string().trim().max(250)).max(25).optional()
});

const organizationOnboardingSchema = z.object({
  role: z.enum(["recruiter", "organizer", "college"]),
  fullName: z.string().trim().min(2).max(120),
  organizationName: z.string().trim().min(2).max(180),
  officialEmail: z.string().trim().email().max(180),
  websiteUrl: z.string().trim().max(250).optional().nullable(),
  registrationIdentifier: z.string().trim().max(100).optional().nullable(),
  stateCode: z.string().trim().max(30).optional().nullable(),
  districtCode: z.string().trim().max(60).optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

const mentorOnboardingSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  expertise: z.array(z.string().trim().max(80)).min(1).max(20),
  experienceYears: z.number().int().min(0).max(70),
  currentDesignation: z.string().trim().min(2).max(120),
  organizationName: z.string().trim().min(2).max(160),
  linkedinUrl: z.string().trim().max(250).optional().nullable(),
  mentorshipInterests: z.array(z.string().trim().max(80)).max(15).optional()
});

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  preferredLanguage: z.string().trim().min(2).max(10).optional(),
  stateCode: z.string().trim().max(30).optional().nullable(),
  districtCode: z.string().trim().max(60).optional().nullable()
});

/**
 * GET /api/v1/auth/me
 * Returns the authenticated user's profile, role, verification status, and role-specific onboarding data.
 */
authRouter.get("/me", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const authUser = req.authUser!;

    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.userId)
      .maybeSingle();

    let studentProfile = null;
    if (authUser.role === "student") {
      const { data } = await supabase
        .from("student_profiles")
        .select("*")
        .eq("user_id", authUser.userId)
        .maybeSingle();
      studentProfile = data ?? null;
    }

    let organizations: unknown[] = [];
    if (["recruiter", "organizer", "college"].includes(authUser.role)) {
      const { data } = await supabase
        .from("organization_members")
        .select("member_role, organizations(*)")
        .eq("user_id", authUser.userId);
      organizations = data ?? [];
    }

    let jurisdiction = null;
    if (authUser.role === "government") {
      const { data } = await supabase
        .from("government_jurisdictions")
        .select("*")
        .eq("user_id", authUser.userId)
        .maybeSingle();
      jurisdiction = data ?? null;
    }

    sendSuccess(res, {
      user: authUser,
      profileExists: Boolean(profile),
      profile,
      studentProfile,
      organizations,
      jurisdiction
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/v1/auth/sync-profile
 * Idempotently creates or updates the user's public.profiles row.
 * Never allows client-side assignment of 'government' or 'admin' roles.
 */
authRouter.post("/sync-profile", authenticateUser, async (req, res, next) => {
  try {
    const parsed = syncProfileSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid profile sync payload.", parsed.error.flatten());
    }

    const supabase = req.supabase!;
    const authUser = req.authUser!;

    const { data: existing } = await supabase
      .from("profiles")
      .select("id, role, verification_status, full_name, preferred_language")
      .eq("id", authUser.userId)
      .maybeSingle();

    if (existing) {
      sendSuccess(res, { profile: existing, created: false });
      return;
    }

    const requestedRole = parsed.data.role ?? "student";
    // RLS p_profiles_insert_own requires role = 'student' and verification_status = 'pending' on initial insert.
    const { data: created, error } = await supabase
      .from("profiles")
      .insert({
        id: authUser.userId,
        email: authUser.email,
        full_name: parsed.data.fullName ?? authUser.fullName,
        role: "student",
        verification_status: "pending",
        preferred_language: parsed.data.preferredLanguage ?? "en"
      })
      .select("*")
      .single();

    if (error) {
      throw new AppError(400, "PROFILE_SYNC_FAILED", "Unable to initialize your user profile. Please try again.");
    }

    sendSuccess(res, { profile: created, requestedRole, created: true }, 201);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/v1/auth/onboarding/student
 * Saves step-by-step student onboarding progress into profiles + student_profiles.
 */
authRouter.post("/onboarding/student", authenticateUser, async (req, res, next) => {
  try {
    const parsed = studentOnboardingSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid student onboarding payload.", parsed.error.flatten());
    }

    const supabase = req.supabase!;
    const authUser = req.authUser!;
    const payload = parsed.data;

    // Ensure parent profile exists first (satisfies p_profiles_insert_own RLS: role='student', verification_status='pending')
    const { data: existingProfile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", authUser.userId)
      .maybeSingle();

    if (!existingProfile) {
      const { error: insertProfileError } = await supabase.from("profiles").insert({
        id: authUser.userId,
        email: authUser.email,
        full_name: payload.fullName ?? authUser.fullName,
        role: "student",
        verification_status: "pending",
        phone: payload.phone ?? null,
        state_code: payload.stateCode ?? null,
        district_code: payload.districtCode ?? null,
        preferred_language: payload.preferredLanguage ?? "en"
      });
      if (insertProfileError) {
        throw new AppError(400, "PROFILE_INIT_FAILED", "Unable to initialize your student profile. Please try again.");
      }
    } else {
      const profileUpdates: Record<string, unknown> = {
        updated_at: new Date().toISOString()
      };
      if (payload.fullName) profileUpdates.full_name = payload.fullName;
      if (payload.phone !== undefined) profileUpdates.phone = payload.phone;
      if (payload.stateCode !== undefined) profileUpdates.state_code = payload.stateCode;
      if (payload.districtCode !== undefined) profileUpdates.district_code = payload.districtCode;
      if (payload.preferredLanguage) profileUpdates.preferred_language = payload.preferredLanguage;

      const { error: updateProfileError } = await supabase
        .from("profiles")
        .update(profileUpdates)
        .eq("id", authUser.userId);
      if (updateProfileError) {
        throw new AppError(400, "PROFILE_UPDATE_FAILED", "Unable to update your profile details.");
      }
    }

    // Fetch existing student_profiles to merge portfolio_config
    const { data: existingStudent } = await supabase
      .from("student_profiles")
      .select("portfolio_config")
      .eq("user_id", authUser.userId)
      .maybeSingle();

    const existingConfig =
      (existingStudent?.portfolio_config as Record<string, unknown> | undefined) ?? {};

    const mergedConfig: Record<string, unknown> = {
      ...existingConfig,
      onboardingStep: payload.step ?? existingConfig.onboardingStep ?? 1,
      onboardingCompleted:
        payload.completed ?? existingConfig.onboardingCompleted ?? false,
      city: payload.city ?? existingConfig.city ?? null,
      collegeName: payload.collegeName ?? existingConfig.collegeName ?? null,
      university: payload.university ?? existingConfig.university ?? null,
      qualification: payload.qualification ?? existingConfig.qualification ?? null,
      academicYear: payload.academicYear ?? existingConfig.academicYear ?? null,
      semester: payload.semester ?? existingConfig.semester ?? null,
      technicalSkills: payload.technicalSkills ?? existingConfig.technicalSkills ?? [],
      softSkills: payload.softSkills ?? existingConfig.softSkills ?? [],
      linkedinUrl: payload.linkedinUrl ?? existingConfig.linkedinUrl ?? null,
      githubUrl: payload.githubUrl ?? existingConfig.githubUrl ?? null,
      portfolioUrl: payload.portfolioUrl ?? existingConfig.portfolioUrl ?? null,
      preferredWorkLocation:
        payload.preferredWorkLocation ?? existingConfig.preferredWorkLocation ?? null,
      workMode: payload.workMode ?? existingConfig.workMode ?? null,
      headline: payload.headline !== undefined ? payload.headline : (existingConfig.headline ?? null),
      summary: payload.summary !== undefined ? payload.summary : (existingConfig.summary ?? null),
      languages: payload.languages ?? existingConfig.languages ?? [],
      educationHistory: payload.educationHistory ?? existingConfig.educationHistory ?? [],
      projects: payload.projects ?? existingConfig.projects ?? [],
      internships: payload.internships ?? existingConfig.internships ?? [],
      certifications: payload.certifications ?? existingConfig.certifications ?? [],
      achievements: payload.achievements ?? existingConfig.achievements ?? []
    };

    const studentUpsert: Record<string, unknown> = {
      user_id: authUser.userId,
      portfolio_config: mergedConfig
    };
    if (payload.department !== undefined) studentUpsert.department = payload.department;
    if (payload.degree !== undefined) studentUpsert.degree = payload.degree;
    if (payload.graduationYear !== undefined) studentUpsert.graduation_year = payload.graduationYear;
    if (payload.cgpa !== undefined) studentUpsert.cgpa = payload.cgpa;
    if (payload.careerInterests !== undefined) studentUpsert.career_interests = payload.careerInterests;
    if (payload.targetRoles !== undefined) studentUpsert.target_roles = payload.targetRoles;

    const { data: studentProfile, error } = await supabase
      .from("student_profiles")
      .upsert(studentUpsert, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error) {
      throw new AppError(400, "STUDENT_ONBOARDING_FAILED", error.message);
    }

    sendSuccess(res, { studentProfile });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/v1/auth/onboarding/organization
 * Saves Recruiter, Organizer, or College onboarding and creates an organization verification request.
 */
authRouter.post("/onboarding/organization", authenticateUser, async (req, res, next) => {
  try {
    const parsed = organizationOnboardingSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid organization onboarding payload.", parsed.error.flatten());
    }

    const supabase = req.supabase!;
    const authUser = req.authUser!;
    const payload = parsed.data;

    const orgTypeMap: Record<"recruiter" | "organizer" | "college", string> = {
      recruiter: "company",
      organizer: "organizer_body",
      college: "college"
    };

    await supabase
      .from("profiles")
      .upsert(
        {
          id: authUser.userId,
          email: authUser.email,
          full_name: payload.fullName,
          role: payload.role,
          verification_status: "under_review",
          state_code: payload.stateCode ?? null,
          district_code: payload.districtCode ?? null,
          updated_at: new Date().toISOString()
        },
        { onConflict: "id" }
      );

    const officialDomain = payload.officialEmail.split("@")[1] ?? null;

    const { data: org, error: orgError } = await supabase
      .from("organizations")
      .insert({
        org_type: orgTypeMap[payload.role],
        name: payload.organizationName,
        registration_identifier: payload.registrationIdentifier ?? null,
        official_domain: officialDomain,
        website_url: payload.websiteUrl ?? null,
        state_code: payload.stateCode ?? null,
        district_code: payload.districtCode ?? null,
        verification_status: "under_review"
      })
      .select("*")
      .single();

    if (orgError) {
      throw new AppError(400, "ORG_CREATION_FAILED", orgError.message);
    }

    await supabase.from("organization_members").upsert(
      {
        organization_id: org.id,
        user_id: authUser.userId,
        member_role: "owner"
      },
      { onConflict: "organization_id,user_id" }
    );

    sendSuccess(res, { organization: org, verificationStatus: "under_review" }, 201);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/v1/auth/onboarding/mentor
 * Saves Mentor onboarding and sets verification_status to under_review.
 */
authRouter.post("/onboarding/mentor", authenticateUser, async (req, res, next) => {
  try {
    const parsed = mentorOnboardingSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid mentor onboarding payload.", parsed.error.flatten());
    }

    const supabase = req.supabase!;
    const authUser = req.authUser!;
    const payload = parsed.data;

    const { data: profile, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: authUser.userId,
          email: authUser.email,
          full_name: payload.fullName,
          role: "mentor",
          verification_status: "under_review",
          updated_at: new Date().toISOString()
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error) {
      throw new AppError(400, "MENTOR_ONBOARDING_FAILED", error.message);
    }

    sendSuccess(res, { profile, verificationStatus: "under_review" });
  } catch (err) {
    next(err);
  }
});

/**
 * PATCH /api/v1/auth/profile
 * Updates basic user profile fields and preferences.
 */
authRouter.patch("/profile", authenticateUser, async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid profile update payload.", parsed.error.flatten());
    }

    const supabase = req.supabase!;
    const authUser = req.authUser!;

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString()
    };
    if (parsed.data.fullName !== undefined) updates.full_name = parsed.data.fullName;
    if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;
    if (parsed.data.preferredLanguage !== undefined) {
      updates.preferred_language = parsed.data.preferredLanguage;
    }
    if (parsed.data.stateCode !== undefined) updates.state_code = parsed.data.stateCode;
    if (parsed.data.districtCode !== undefined) updates.district_code = parsed.data.districtCode;

    const { data: profile, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", authUser.userId)
      .select("*")
      .single();

    if (error) {
      throw new AppError(400, "PROFILE_UPDATE_FAILED", error.message);
    }

    sendSuccess(res, { profile });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/v1/auth/resume/parse
 * Parses an uploaded PDF or DOCX resume server-side and returns structured fields for user review.
 */
authRouter.post(
  "/resume/parse",
  authenticateUser,
  upload.single("file"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError(400, "MISSING_FILE", "Please upload a PDF or DOCX resume file.");
      }

      const result = await parseResumeBuffer(
        req.file.buffer,
        req.file.originalname,
        req.file.mimetype
      );

      sendSuccess(res, result);
    } catch (err) {
      if (err instanceof Error && err.message.includes("Unsupported file format")) {
        next(new AppError(400, "UNSUPPORTED_FILE_TYPE", err.message));
        return;
      }
      next(err);
    }
  }
);
