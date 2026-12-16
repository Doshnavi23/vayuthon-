import type { NextFunction, Request, Response } from "express";
import {
  hasPermission,
  requiresOrganizationVerification,
  type PermissionKey,
  type UserRole,
  type VerificationStatus
} from "@yuva-bharath/shared";
import { AppError } from "../utils/http.js";

export interface AuthenticatedUserContext {
  userId: string;
  email: string;
  role: UserRole;
  verificationStatus: VerificationStatus;
  stateCode?: string;
  districtCode?: string;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUserContext;
    }
  }
}

/**
 * Phase 1 auth scaffold: extracts Bearer token and delegates validation to Supabase Auth in Phase 2.
 * Fails closed (401) whenever a protected route is invoked without a verified session.
 */
export function authenticateUser(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    next(new AppError(401, "UNAUTHORIZED", "Missing or invalid Authorization Bearer token."));
    return;
  }

  // Phase 2 wires Supabase JWT verification + profiles lookup.
  // Failing closed guarantees protected endpoints are never accidentally exposed.
  next(
    new AppError(
      501,
      "AUTH_NOT_CONFIGURED",
      "Supabase Auth verification activates in Phase 2. Configure Supabase credentials to authenticate sessions."
    )
  );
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
