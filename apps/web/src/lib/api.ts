import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  HealthPayload,
  InnovationStage,
  PortalDefinition,
  UserRole
} from "@yuva-bharath/shared";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export interface ArchitectureMeta {
  productName: string;
  tagline: string;
  portals: PortalDefinition[];
  innovationLoop: InnovationStage[];
  privacyGuarantees: {
    governmentZeroPii: boolean;
    kAnonymityThreshold: number;
    consentFirstProctoring: boolean;
  };
}

export interface RoleMetaItem {
  role: UserRole;
  name: string;
  route: string;
  verificationGate: string;
  permissions: string[];
}

async function requestJson<T>(path: string, includeDevMetaHeader = false): Promise<T> {
  const url = `${API_BASE.replace(/\/$/, "")}${path}`;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (includeDevMetaHeader && import.meta.env.DEV) {
    headers["X-YB-Internal-Shell"] = "phase1-dev";
  }

  const response = await fetch(url, { headers });

  const body = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;
  if (!response.ok || !body.success) {
    const message = !body.success ? body.error.message : `HTTP ${response.status}`;
    throw new Error(message);
  }
  return body.data;
}

export const apiClient = {
  getHealth: () => requestJson<HealthPayload>("/health"),
  getArchitectureMeta: () => requestJson<ArchitectureMeta>("/meta/architecture", true),
  getRolesMeta: () => requestJson<{ roles: RoleMetaItem[] }>("/meta/roles", true)
};
