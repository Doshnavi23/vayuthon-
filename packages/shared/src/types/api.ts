import { z } from "zod";
import { USER_ROLES, VERIFICATION_STATUSES } from "../constants/domain.js";

export const userRoleSchema = z.enum(USER_ROLES);
export const verificationStatusSchema = z.enum(VERIFICATION_STATUSES);

export const apiMetaSchema = z.object({
  requestId: z.string(),
  timestamp: z.string()
});

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: {
    requestId: string;
    timestamp: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    requestId: string;
    timestamp: string;
  };
}

export interface HealthPayload {
  service: string;
  status: "ok" | "degraded";
  version: string;
  uptimeSeconds: number;
}

export interface InternalDiagnosticsPayload extends HealthPayload {
  environment: string;
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  phase: string;
}
