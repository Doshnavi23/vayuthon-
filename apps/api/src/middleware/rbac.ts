import type { NextFunction, Request, Response } from "express";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  hasPermission,
  requiresOrganizationVerification,
  type PermissionKey,
  type UserRole,
  type VerificationStatus
} from "@yuva-bharath/shared";
import { isDevMetaShellAllowed } from "../config/env.js";
import { createSupabaseUserClient } from "../lib/supabase.js";
import { AppError } from "../utils/http.js";

export interface AuthenticatedUserContext {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  preferredLanguage: string;
  stateCode?: string | null;
  districtCode?: string | null;
  stateCodeJurisdiction?: string | null;
  districtCodeJurisdiction?: string | null;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUserContext;
      supabase?: SupabaseClient;
    }
  }
}

/**
 * Verifies the caller's Supabase JWT using a user-scoped client (publishable key + Bearer token).
 * Loads the authoritative role and verification_status from public.profiles (never trusts client metadata).
 * Fails closed (401/403) whenever a protected route is invoked without a valid session.
 */
export async function authenticateUser(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next(new AppError(401, "UNAUTHORIZED", "Missing or invalid Authorization Bearer token."));
    return;
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    next(new AppError(401, "UNAUTHORIZED", "Empty Authorization Bearer token."));
    return;
  }

  const supabase = createSupabaseUserClient(token);
  if (!supabase) {
    next(
      new AppError(
        503,
        "AUTH_NOT_CONFIGURED",
        "Supabase authentication is not configured on the server."
      )
    );
    return;
  }

  try {
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) {
      next(new AppError(401, "INVALID_TOKEN", "Invalid or expired authentication session."));
      return;
    }

    const user = userData.user;
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email, full_name, role, verification_status, preferred_language, state_code, district_code")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      next(new AppError(500, "PROFILE_LOOKUP_FAILED", "Failed to verify user profile."));
      return;
    }

    // If profile does not exist yet (e.g. first-time OAuth login before sync-profile),
    // attach minimal context with default 'student' role and 'pending' status.
    const role: UserRole = (profile?.role as UserRole | undefined) ?? "student";
    const verificationStatus: VerificationStatus =
      (profile?.verification_status as VerificationStatus | undefined) ?? "pending";

    if (verificationStatus === "suspended") {
      next(
        new AppError(
          403,
          "ACCOUNT_SUSPENDED",
          "Your account has been suspended. Please contact YUVA BHARATH support."
        )
      );
      return;
    }

    let stateCodeJurisdiction: string | null = null;
    let districtCodeJurisdiction: string | null = null;

    if (role === "government") {
      const { data: jurisdiction } = await supabase
        .from("government_jurisdictions")
        .select("state_code, district_code")
        .eq("user_id", user.id)
        .maybeSingle();
      stateCodeJurisdiction = jurisdiction?.state_code ?? null;
      districtCodeJurisdiction = jurisdiction?.district_code ?? null;
    }

    req.supabase = supabase;
    req.authUser = {
      userId: user.id,
      email: profile?.email ?? user.email ?? "",
      fullName:
        profile?.full_name ??
        (user.user_metadata?.full_name as string | undefined) ??
        user.email?.split("@")[0] ??
        "User",
      role,
      verificationStatus,
      preferredLanguage: profile?.preferred_language ?? "en",
      stateCode: profile?.state_code ?? null,
      districtCode: profile?.district_code ?? null,
      stateCodeJurisdiction,
      districtCodeJurisdiction
    };

    next();
  } catch {
    next(new AppError(401, "AUTH_VERIFICATION_ERROR", "Authentication verification failed."));
  }
}

/**
 * Restricts internal architecture & role metadata endpoints.
 * In production, strictly requires an authenticated admin session.
 * In development only, allows explicit internal shell header X-YB-Internal-Shell: phase1-dev.
 */
export function requireInternalOrAuth(req: Request, res: Response, next: NextFunction): void {
  if (isDevMetaShellAllowed() && req.headers["x-yb-internal-shell"] === "phase1-dev") {
    next();
    return;
  }
  void authenticateUser(req, res, (err?: unknown) => {
    if (err) {
      next(err);
      return;
    }
    requirePermission("admin:audit_logs:read")(req, res, next);
  });
}

export function requirePermission(permission: PermissionKey) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      next(new AppError(401, "UNAUTHORIZED", "Authentication context is required."));
      return;
    }

    if (!hasPermission(req.authUser.role, permission)) {
      next(
        new AppError(
          403,
          "FORBIDDEN_ROLE",
          `Role '${req.authUser.role}' lacks required permission '${permission}'.`
        )
      );
      return;
    }

    if (
      requiresOrganizationVerification(req.authUser.role) &&
      req.authUser.verificationStatus !== "verified"
    ) {
      next(
        new AppError(
          403,
          "ENTITY_NOT_VERIFIED",
          "Your institutional or official account must be verified before performing this action."
        )
      );
      return;
    }

    next();
  };
}
