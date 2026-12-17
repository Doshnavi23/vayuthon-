import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  env,
  getSupabasePublishableKey,
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured
} from "../config/env.js";

/**
 * Creates a request-scoped Supabase client authenticated as the caller's JWT.
 * Enforces PostgreSQL Row Level Security (RLS) for all user-facing queries.
 */
export function createSupabaseUserClient(accessToken: string): SupabaseClient | null {
  const publishableKey = getSupabasePublishableKey();
  if (!isSupabaseConfigured() || !env.SUPABASE_URL || !publishableKey) {
    return null;
  }

  return createClient(env.SUPABASE_URL, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  });
}

let cachedServiceClient: SupabaseClient | null = null;

/**
 * Server-only privileged client bypassing RLS for system workflows (audit logs, AI grading).
 * Never expose this client or its key to the frontend.
 */
export function getSupabaseServiceClient(): SupabaseClient | null {
  if (!isSupabaseServiceRoleConfigured() || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  if (!cachedServiceClient) {
    cachedServiceClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }
  return cachedServiceClient;
}

export async function testSupabaseConnection(): Promise<{
  configured: boolean;
  reachable: boolean;
  reason?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, reachable: false, reason: "Supabase environment variables not configured" };
  }
  const publishableKey = getSupabasePublishableKey();
  if (!env.SUPABASE_URL || !publishableKey) {
    return { configured: false, reachable: false, reason: "Missing Supabase URL or publishable key" };
  }

  try {
    const client = createClient(env.SUPABASE_URL, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const { error } = await client.from("states_districts").select("state_code").limit(1);
    if (error) {
      return { configured: true, reachable: false, reason: error.message };
    }
    return { configured: true, reachable: true };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      reason: err instanceof Error ? err.message : "Unknown connection failure"
    };
  }
}
