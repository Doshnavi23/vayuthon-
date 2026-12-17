import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import { env, getSupabasePublishableKey, isSupabaseConfigured } from "../../config/env.js";
import { sendSuccess } from "../../utils/http.js";

export const locationsRouter = Router();

function getPublicSupabase() {
  const key = getSupabasePublishableKey();
  if (!isSupabaseConfigured() || !env.SUPABASE_URL || !key) return null;
  return createClient(env.SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

const ACRONYM_EXPANSIONS: Record<string, string> = {
  ciet: "Chalapathi Institute of Engineering",
  "iit madras": "Indian Institute of Technology%Chennai",
  iitm: "Indian Institute of Technology%Chennai",
  srm: "S.R.M. Institute",
  srmist: "S.R.M. Institute",
  vit: "Vellore Institute of Technology",
  bec: "Bapatla Engineering College",
  rkce: "R.K. College of Engineering"
};

locationsRouter.get("/states", async (_req, res, next) => {
  try {
    const supabase = getPublicSupabase();
    if (!supabase) {
      sendSuccess(res, { states: [], total: 0, source: "unconfigured" });
      return;
    }
    const { data, error } = await supabase
      .from("india_states")
      .select("code, name, type")
      .order("name", { ascending: true });
    if (error) throw error;
    sendSuccess(res, { states: data ?? [], total: data?.length ?? 0, source: "supabase" });
  } catch (err) {
    next(err);
  }
});

locationsRouter.get("/districts", async (req, res, next) => {
  try {
    const stateCode = String(req.query.state ?? "").trim().toUpperCase();
    if (!stateCode) {
      sendSuccess(res, { stateCode, districts: [], total: 0 });
      return;
    }
    const supabase = getPublicSupabase();
    if (!supabase) {
      sendSuccess(res, { stateCode, districts: [], total: 0, source: "unconfigured" });
      return;
    }
    const { data, error } = await supabase
      .from("india_districts")
      .select("name, lgd_code")
      .eq("state_code", stateCode)
      .order("name", { ascending: true });
    if (error) throw error;
    const districts = (data ?? []).map((d) => d.name as string);
    sendSuccess(res, { stateCode, districts, total: districts.length, source: "supabase" });
  } catch (err) {
    next(err);
  }
});

locationsRouter.get("/institutions", async (req, res, next) => {
  try {
    const stateCode = String(req.query.state ?? "").trim().toUpperCase();
    const district = String(req.query.district ?? "").trim();
    const rawQ = String(req.query.q ?? "").trim();
    const page = Math.max(1, Number(req.query.page ?? 1) || 1);
    const limit = Math.min(20, Math.max(1, Number(req.query.limit ?? 20) || 20));
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const supabase = getPublicSupabase();
    if (!supabase) {
      sendSuccess(res, { items: [], page, limit, total: 0, source: "unconfigured" });
      return;
    }

    let query = supabase
      .from("institutions")
      .select("official_identifier, name, institution_type, state_code, district_name", {
        count: "exact"
      });

    if (stateCode) query = query.eq("state_code", stateCode);
    if (district) query = query.ilike("district_name", district);

    if (rawQ) {
      const expanded = ACRONYM_EXPANSIONS[rawQ.toLowerCase()] ?? rawQ;
      const pattern = `%${expanded}%`;
      query = query.or(`name.ilike.${pattern},official_identifier.ilike.%${rawQ}%`);
    }

    const { data, count, error } = await query
      .order("name", { ascending: true })
      .range(from, to);

    if (error) throw error;

    sendSuccess(res, {
      items: data ?? [],
      page,
      limit,
      total: count ?? 0,
      source: "supabase"
    });
  } catch (err) {
    next(err);
  }
});
