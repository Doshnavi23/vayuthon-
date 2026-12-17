import { Router } from "express";
import {
  CORE_INNOVATION_LOOP,
  PORTAL_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
  type HealthPayload,
  type InternalDiagnosticsPayload
} from "@yuva-bharath/shared";
import {
  env,
  isGeminiConfigured,
  isSupabaseConfigured
} from "../../config/env.js";
import { strictMetaRateLimiter } from "../../middleware/rateLimit.js";
import {
  authenticateUser,
  requireInternalOrAuth,
  requirePermission
} from "../../middleware/rbac.js";
import { sendSuccess } from "../../utils/http.js";
import { authRouter } from "./auth.js";
import { locationsRouter } from "./locations.js";
import { resumesRouter } from "./resumes.js";
import { workflowsRouter } from "./workflows.js";

export const v1Router = Router();

v1Router.use("/auth", authRouter);
v1Router.use("/locations", locationsRouter);
v1Router.use("/resumes", resumesRouter);
v1Router.use("/workflows", workflowsRouter);

// Public health check exposes ONLY basic operational status — zero config/secret flags.
v1Router.get("/health", (_req, res) => {
  const health: HealthPayload = {
    service: "yuva-bharath-api",
    status: "ok",
    version: "0.1.0",
    uptimeSeconds: Math.floor(process.uptime())
  };
  sendSuccess(res, health);
});

// Restricted internal architecture & role metadata
v1Router.get("/meta/architecture", strictMetaRateLimiter, requireInternalOrAuth, (_req, res) => {
  sendSuccess(res, {
    productName: "YUVA BHARATH",
    tagline: "From Student Potential to Real Opportunities",
    portals: PORTAL_DEFINITIONS,
    innovationLoop: CORE_INNOVATION_LOOP,
    privacyGuarantees: {
      governmentZeroPii: true,
      kAnonymityThreshold: env.GOVERNMENT_K_ANONYMITY_MIN,
      consentFirstProctoring: true
    }
  });
});

v1Router.get("/meta/roles", strictMetaRateLimiter, requireInternalOrAuth, (_req, res) => {
  sendSuccess(res, {
    roles: PORTAL_DEFINITIONS.map((portal) => ({
      role: portal.role,
      name: portal.name,
      route: portal.route,
      verificationGate: portal.verificationGate,
      permissions: ROLE_PERMISSION_MATRIX[portal.role]
    }))
  });
});

// Admin-only internal diagnostics (replaces leaking env/config flags on public /health)
v1Router.get(
  "/internal/diagnostics",
  authenticateUser,
  requirePermission("admin:audit_logs:read"),
  (_req, res) => {
    const diagnostics: InternalDiagnosticsPayload = {
      service: "yuva-bharath-api",
      status: "ok",
      version: "0.1.0",
      uptimeSeconds: Math.floor(process.uptime()),
      environment: env.NODE_ENV,
      supabaseConfigured: isSupabaseConfigured(),
      geminiConfigured: isGeminiConfigured(),
      phase: "Phase 2A — Database & Security Foundation"
    };
    sendSuccess(res, diagnostics);
  }
);

// Protected portal route check (validates fail-closed RBAC scaffold)
v1Router.get(
  "/government/regional-summary",
  authenticateUser,
  requirePermission("government:regional_intelligence:read"),
  (_req, res) => {
    sendSuccess(res, { status: "Phase 7 endpoint guarded" });
  }
);
