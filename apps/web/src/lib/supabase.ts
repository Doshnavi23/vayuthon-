import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);

export function isSupabaseBrowserConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
      !supabaseUrl.includes("your-project-id") &&
      supabasePublishableKey &&
      !supabasePublishableKey.includes("your-supabase")
  );
}

let cachedClient: SupabaseClient | null = null;

/**
 * Browser-safe Supabase client using ONLY the public URL and publishable key.
 * Returns null safely until local environment credentials are provided.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseBrowserConfigured() || !supabaseUrl || !supabasePublishableKey) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }
  return cachedClient;
}
