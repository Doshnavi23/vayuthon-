import type { UserRole } from "../constants/domain.js";

export type PermissionKey =
  | "student:profile:manage"
  | "student:resume:manage"
  | "student:digital_twin:read"
  | "student:smart_apply:use"
  | "student:verification:take"
  | "recruiter:opportunity:post"
  | "recruiter:talent:discover"
  | "organizer:event:manage"
  | "college:analytics:read"
  | "mentor:sessions:manage"
  | "verification:review:flagged"
  | "government:regional_intelligence:read"
  | "government:course:generate"
  | "government:program:approve"
  | "admin:entities:verify"
  | "admin:government:authorize"
  | "admin:moderation:manage"
  | "admin:audit_logs:read";

export const ROLE_PERMISSION_MATRIX: Record<UserRole, PermissionKey[]> = {
  student: [
    "student:profile:manage",
    "student:resume:manage",
    "student:digital_twin:read",
    "student:smart_apply:use",
    "student:verification:take"
  ],
  recruiter: [
    "recruiter:opportunity:post",
    "recruiter:talent:discover"
  ],
  organizer: [
    "organizer:event:manage"
  ],
  college: [
    "college:analytics:read"
  ],
  mentor: [
    "mentor:sessions:manage",
    "verification:review:flagged"
  ],
  government: [
    "government:regional_intelligence:read",
    "government:course:generate",
    "government:program:approve"
  ],
  admin: [
    "verification:review:flagged",
    "admin:entities:verify",
    "admin:government:authorize",
    "admin:moderation:manage",
    "admin:audit_logs:read"
  ]
};

export function hasPermission(role: UserRole, permission: PermissionKey): boolean {
  return ROLE_PERMISSION_MATRIX[role].includes(permission);
}

export function requiresOrganizationVerification(role: UserRole): boolean {
  return role !== "student" && role !== "admin";
}
