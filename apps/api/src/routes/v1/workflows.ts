import { Router } from "express";
import { z } from "zod";
import { authenticateUser, requirePermission } from "../../middleware/rbac.js";
import { assessRecruitmentRisk } from "../../services/fraudDetector.js";
import { generateCareerAdvice, type AiLanguage } from "../../services/gemini.js";
import { AppError, sendSuccess } from "../../utils/http.js";

export const workflowsRouter = Router();

const createOpportunitySchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(4000),
  category: z.enum([
    "job",
    "internship",
    "hackathon",
    "government_job",
    "scholarship",
    "workshop",
    "business_competition"
  ]),
  locationState: z.string().trim().max(40).optional().nullable(),
  isRemote: z.boolean().default(false)
});

const applySchema = z.object({
  resumeId: z.string().uuid().optional().nullable(),
  coverLetterText: z.string().trim().max(2000).optional().nullable()
});

workflowsRouter.get("/opportunities", async (req, res, next) => {
  try {
    const supabase = req.supabase;
    if (!supabase) {
      sendSuccess(res, { opportunities: [] });
      return;
    }
    const { data, error } = await supabase
      .from("opportunities")
      .select("id, title, description, category, location_state, is_remote, created_at")
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw new AppError(400, "OPPORTUNITIES_FETCH_FAILED", "Unable to load opportunities.");
    sendSuccess(res, { opportunities: data ?? [] });
  } catch (err) {
    next(err);
  }
});

workflowsRouter.post("/opportunities", authenticateUser, async (req, res, next) => {
  try {
    const parsed = createOpportunitySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid opportunity payload.", parsed.error.flatten());
    }
    if (!["recruiter", "college", "organizer", "government", "admin"].includes(req.authUser!.role)) {
      throw new AppError(403, "FORBIDDEN", "Only verified organizations or admins can post opportunities.");
    }
    const supabase = req.supabase!;
    const moderationStatus = req.authUser!.role === "admin" ? "approved" : "pending_review";
    const { data, error } = await supabase
      .from("opportunities")
      .insert({
        posted_by_user_id: req.authUser!.userId,
        category: parsed.data.category,
        title: parsed.data.title,
        description: parsed.data.description,
        location_state: parsed.data.locationState ?? null,
        is_remote: parsed.data.isRemote,
        moderation_status: moderationStatus
      })
      .select("*")
      .single();
    if (error) throw new AppError(400, "OPPORTUNITY_CREATE_FAILED", "Unable to publish opportunity.");
    sendSuccess(res, { opportunity: data }, 201);
  } catch (err) {
    next(err);
  }
});

workflowsRouter.post("/opportunities/:id/apply", authenticateUser, async (req, res, next) => {
  try {
    const parsed = applySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid application payload.");
    }
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("applications")
      .insert({
        student_id: req.authUser!.userId,
        opportunity_id: req.params.id,
        resume_id: parsed.data.resumeId ?? null,
        cover_letter_text: parsed.data.coverLetterText ?? null,
        status: "submitted"
      })
      .select("*")
      .single();
    if (error) throw new AppError(400, "APPLICATION_FAILED", "Unable to submit application.");
    sendSuccess(res, { application: data }, 201);
  } catch (err) {
    next(err);
  }
});

workflowsRouter.get("/applications/mine", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("applications")
      .select("id, opportunity_id, status, submitted_at, opportunities(title, category)")
      .eq("student_id", req.authUser!.userId)
      .order("submitted_at", { ascending: false });
    if (error) throw new AppError(400, "APPLICATIONS_FETCH_FAILED", "Unable to load applications.");
    sendSuccess(res, { applications: data ?? [] });
  } catch (err) {
    next(err);
  }
});

workflowsRouter.patch("/applications/:id/status", authenticateUser, async (req, res, next) => {
  try {
    const status = String(req.body?.status ?? "").trim();
    if (!["shortlisted", "assessment", "interview", "offered", "rejected"].includes(status)) {
      throw new AppError(400, "VALIDATION_ERROR", "Invalid application status.");
    }
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("applications")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .select("*")
      .single();
    if (error) throw new AppError(400, "STATUS_UPDATE_FAILED", "Unable to update application status.");

    if (data?.student_id) {
      await supabase.from("notifications").insert({
        user_id: data.student_id,
        title: `Application ${status}`,
        message: `Your application status was updated to ${status}.`,
        is_read: false
      });
    }

    sendSuccess(res, { application: data });
  } catch (err) {
    next(err);
  }
});

workflowsRouter.get(
  "/admin/verifications",
  authenticateUser,
  requirePermission("admin:audit_logs:read"),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, verification_status, created_at")
        .in("verification_status", ["pending", "under_review"])
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw new AppError(400, "VERIFICATIONS_FETCH_FAILED", "Unable to load verification queue.");
      sendSuccess(res, { requests: data ?? [] });
    } catch (err) {
      next(err);
    }
  }
);

workflowsRouter.patch(
  "/admin/verifications/:userId",
  authenticateUser,
  requirePermission("admin:audit_logs:read"),
  async (req, res, next) => {
    try {
      const status = String(req.body?.status ?? "").trim();
      if (!["verified", "rejected", "suspended"].includes(status)) {
        throw new AppError(400, "VALIDATION_ERROR", "Status must be verified, rejected, or suspended.");
      }
      const supabase = req.supabase!;
      const { data, error } = await supabase
        .from("profiles")
        .update({ verification_status: status, updated_at: new Date().toISOString() })
        .eq("id", req.params.userId)
        .select("id, full_name, email, role, verification_status")
        .single();
      if (error) throw new AppError(400, "VERIFICATION_UPDATE_FAILED", "Unable to update verification status.");

      await supabase.from("notifications").insert({
        user_id: req.params.userId,
        title: `Account ${status}`,
        message: `Your account verification status is now ${status}.`,
        is_read: false
      });

      sendSuccess(res, { profile: data });
    } catch (err) {
      next(err);
    }
  }
);

workflowsRouter.get("/recruiter/applicants", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("applications")
      .select("id, opportunity_id, student_id, status, submitted_at, profiles(full_name, email)")
      .order("submitted_at", { ascending: false })
      .limit(50);
    if (error) throw new AppError(400, "APPLICANTS_FETCH_FAILED", "Unable to load applicants.");
    sendSuccess(res, { applicants: data ?? [] });
  } catch (err) {
    next(err);
  }
});

workflowsRouter.get(
  "/admin/users",
  authenticateUser,
  requirePermission("admin:audit_logs:read"),
  async (req, res, next) => {
    try {
      const supabase = req.supabase!;
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, role, verification_status, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw new AppError(400, "USERS_FETCH_FAILED", "Unable to load users.");
      sendSuccess(res, { users: data ?? [] });
    } catch (err) {
      next(err);
    }
  }
);

workflowsRouter.get("/notifications", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", req.authUser!.userId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) {
      sendSuccess(res, { notifications: [], unreadCount: 0 });
      return;
    }
    const list = data ?? [];
    const unreadCount = list.filter((n: { is_read?: boolean }) => !n.is_read).length;
    sendSuccess(res, { notifications: list, unreadCount });
  } catch (err) {
    next(err);
  }
});

workflowsRouter.patch("/notifications/:id/read", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", req.params.id)
      .eq("user_id", req.authUser!.userId)
      .select("*")
      .single();
    if (error) throw new AppError(400, "NOTIFICATION_UPDATE_FAILED", "Unable to mark notification as read.");
    sendSuccess(res, { notification: data });
  } catch (err) {
    next(err);
  }
});

workflowsRouter.get("/mentors", authenticateUser, async (req, res, next) => {
  try {
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email, verification_status")
      .eq("role", "mentor")
      .eq("verification_status", "verified")
      .limit(30);
    if (error) {
      sendSuccess(res, { mentors: [] });
      return;
    }
    sendSuccess(res, { mentors: data ?? [] });
  } catch (err) {
    next(err);
  }
});

workflowsRouter.post("/mentors/book", authenticateUser, async (req, res, next) => {
  try {
    const mentorId = String(req.body?.mentorId ?? "").trim();
    const topic = String(req.body?.topic ?? "").trim() || "Career Guidance";
    const scheduledAt = String(req.body?.scheduledAt ?? "").trim() || new Date(Date.now() + 86400000).toISOString();
    if (!mentorId) {
      throw new AppError(400, "VALIDATION_ERROR", "mentorId is required.");
    }
    if (mentorId === req.authUser!.userId) {
      throw new AppError(400, "VALIDATION_ERROR", "You cannot book a session with yourself.");
    }
    const supabase = req.supabase!;
    const { data: existing } = await supabase
      .from("mentor_bookings")
      .select("id")
      .eq("mentor_id", mentorId)
      .eq("scheduled_at", scheduledAt)
      .in("status", ["pending", "confirmed"])
      .maybeSingle();
    if (existing) {
      throw new AppError(409, "SLOT_ALREADY_BOOKED", "This mentor slot is already booked.");
    }
    const { data: booking, error: bookErr } = await supabase
      .from("mentor_bookings")
      .insert({
        mentor_id: mentorId,
        student_id: req.authUser!.userId,
        topic,
        scheduled_at: scheduledAt,
        status: "pending"
      })
      .select("*")
      .single();
    if (bookErr) {
      throw new AppError(400, "BOOKING_FAILED", "Unable to create mentor booking.");
    }
    await supabase.from("notifications").insert({
      user_id: mentorId,
      title: "New Mentorship Booking",
      message: `${req.authUser!.fullName} requested a session: ${topic}`,
      is_read: false
    });
    sendSuccess(res, { booked: true, booking }, 201);
  } catch (err) {
    next(err);
  }
});

workflowsRouter.post("/hackathons/register", authenticateUser, async (req, res, next) => {
  try {
    const opportunityId = String(req.body?.opportunityId ?? "").trim();
    const teamName = String(req.body?.teamName ?? "").trim() || "Solo Participant";
    if (!opportunityId) {
      throw new AppError(400, "VALIDATION_ERROR", "opportunityId is required.");
    }
    const teamCode = `YB-TEAM-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const supabase = req.supabase!;
    const { data, error } = await supabase
      .from("applications")
      .insert({
        student_id: req.authUser!.userId,
        opportunity_id: opportunityId,
        cover_letter_text: JSON.stringify({ teamName, teamCode }),
        status: "submitted"
      })
      .select("*")
      .single();
    if (error) throw new AppError(400, "HACKATHON_REG_FAILED", "Unable to register for event.");

    await supabase.from("notifications").insert({
      user_id: req.authUser!.userId,
      title: "Hackathon Registered",
      message: `Registered team "${teamName}" (Code: ${teamCode}).`,
      is_read: false
    });

    sendSuccess(res, { registration: data, teamCode }, 201);
  } catch (err) {
    next(err);
  }
});

workflowsRouter.post("/hackathons/evaluate", authenticateUser, async (req, res, next) => {
  try {
    if (!["organizer", "admin"].includes(req.authUser!.role)) {
      throw new AppError(403, "FORBIDDEN", "Only authorized organizers or admins can submit evaluations.");
    }
    const submissionId = String(req.body?.submissionId ?? "").trim();
    const scores = [
      Number(req.body?.innovation ?? 0),
      Number(req.body?.technical ?? 0),
      Number(req.body?.impact ?? 0),
      Number(req.body?.feasibility ?? 0),
      Number(req.body?.presentation ?? 0)
    ];
    if (scores.some((s) => Number.isNaN(s) || s < 0 || s > 100)) {
      throw new AppError(400, "VALIDATION_ERROR", "All evaluation scores must be between 0 and 100.");
    }
    const [innovation, technical, impact, feasibility, presentation] = scores;
    const weightedScore = Math.round(
      innovation * 0.25 + technical * 0.25 + impact * 0.2 + feasibility * 0.15 + presentation * 0.15
    );
    if (submissionId) {
      const { error } = await req.supabase!.from("hackathon_evaluations").insert({
        submission_id: submissionId,
        judge_id: req.authUser!.userId,
        innovation,
        technical,
        impact,
        feasibility,
        presentation,
        weighted_score: weightedScore
      });
      if (error) {
        throw new AppError(400, "EVALUATION_SAVE_FAILED", "Unable to persist evaluation.");
      }
    }
    sendSuccess(res, { weightedScore, persisted: Boolean(submissionId) }, 201);
  } catch (err) {
    next(err);
  }
});

workflowsRouter.post("/fraud/check", authenticateUser, (req, res, next) => {
  const text = String(req.body?.text ?? "").trim();
  if (text.length < 10) {
    next(new AppError(400, "VALIDATION_ERROR", "Please paste at least 10 characters to analyze."));
    return;
  }
  const assessment = assessRecruitmentRisk(text);
  sendSuccess(res, assessment);
});

workflowsRouter.post("/mock-interview/evaluate", authenticateUser, async (req, res, next) => {
  try {
    const question = String(req.body?.question ?? "").trim();
    const answer = String(req.body?.answer ?? "").trim();
    const language = (["en", "te", "hi"].includes(String(req.body?.language))
      ? req.body.language
      : "en") as AiLanguage;
    if (!question || answer.length < 20) {
      throw new AppError(400, "VALIDATION_ERROR", "Please provide a question and an answer (min 20 chars).");
    }
    const result = await generateCareerAdvice(
      `Evaluate this interview answer concisely and suggest 1 follow-up question.\nQuestion: ${question}\nAnswer: ${answer}`,
      language
    );
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

workflowsRouter.post("/ai-assist", authenticateUser, async (req, res, next) => {
  try {
    const prompt = String(req.body?.prompt ?? "").trim();
    const language = (["en", "te", "hi"].includes(String(req.body?.language))
      ? req.body.language
      : "en") as AiLanguage;
    if (!prompt) {
      throw new AppError(400, "VALIDATION_ERROR", "Please enter a question.");
    }
    const result = await generateCareerAdvice(prompt, language);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});
