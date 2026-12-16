import { Router } from "express";
import {
  CORE_INNOVATION_LOOP,
  PORTAL_DEFINITIONS,
  ROLE_PERMISSION_MATRIX,
  type HealthPayload
} from "@yuva-bharath/shared";
import { env, isGeminiConfigured, isSupabaseConfigured } from "../../config/env.js";
import { authenticateUser, requirePermission } from "../../middleware/rbac.js";
import { sendSuccess } from "../../utils/http.js";

export const v1Router = Router();

v1Router.get("/health", (_req, res) => {
  const health: HealthPayload = {
    service: "yuva-bharath-api",
    status: "ok",
    version: "0.1.0",
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: isGeminiConfigured(),
    phase: "Phase 1 — Foundation Shell"
  };
  sendSuccess(res, health);
});

v1Router.get("/meta/architecture", (_req, res) => {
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

v1Router.get("/meta/roles", (_req, res) => {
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

// Protected portal route check (validates fail-closed RBAC scaffold in Phase 1)
v1Router.get(
  "/government/regional-summary",
  authenticateUser,
  requirePermission("government:regional_intelligence:read"),
  (_req, res) => {
    sendSuccess(res, { status: "Phase 7 endpoint guarded" });
  }
);
