import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  GOVERNMENT_K_ANONYMITY_MIN: z.coerce.number().int().min(10).default(10)
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid API environment configuration:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    env.SUPABASE_URL &&
      !env.SUPABASE_URL.includes("your-project-id") &&
      env.SUPABASE_SERVICE_ROLE_KEY &&
      !env.SUPABASE_SERVICE_ROLE_KEY.includes("your-supabase")
  );
}

export function isGeminiConfigured(): boolean {
  return Boolean(env.GEMINI_API_KEY && !env.GEMINI_API_KEY.includes("your-gemini"));
}
