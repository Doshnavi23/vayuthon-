# SUPABASE_SETUP — Step-by-Step Guide for YUVA BHARATH

Follow these exact steps to provision your free Supabase project and connect it to YUVA BHARATH without exposing secret keys.

---

## Step 1: Open the Official Supabase Website
1. Open [https://supabase.com](https://supabase.com) in your browser.
2. Click **Start your project** (or **Sign In**).

## Step 2: Create a Supabase Account
1. Sign up using **Continue with GitHub** (recommended) or your email address.
2. Create an Organization if prompted (for example: `Yuva Bharath`).

## Step 3: Create the Project
1. Click **New Project**.
2. Choose **Recommended Project Configuration**:
   - **Project Name:** `yuva-bharath-dev`
   - **Database Password:** Generate a strong random password and store it in your password manager (never paste it into chat or commit it to Git).
   - **Region:** **South Asia (Mumbai)** (`ap-south-1`) for lowest latency across India.
   - **Pricing Plan:** **Free** tier (sufficient for Phase 2 development).
3. Wait 1–2 minutes for Supabase to finish provisioning PostgreSQL, Auth, and Storage.

## Step 4: Locate Your Project URL & Keys
1. In the left sidebar of your Supabase Dashboard, open **Project Settings** (gear icon) → **API** (or **Connect** / **API Keys**).
2. Copy ONLY these values directly into your local `.env` files:
   - **Project URL** (`https://<your-project-ref>.supabase.co`)
   - **Publishable / `anon` public key** (safe for frontend browser client; obeys RLS)
   - **`service_role` secret key** (**SERVER-ONLY** — required ONLY in `apps/api/.env`, **NEVER** in `apps/web/.env` or browser code)

> **Security Reminder:** Never paste your `service_role` key or database password into chat, issues, or frontend `.env` files.

## Step 5: Configure Local Environment Files
1. Copy `apps/web/.env.example` to `apps/web/.env` and fill in:
   ```env
   VITE_APP_NAME="YUVA BHARATH"
   VITE_APP_TAGLINE="From Student Potential to Real Opportunities"
   VITE_API_BASE_URL=http://localhost:4000/api/v1
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>
   ```
2. Copy `apps/api/.env.example` to `apps/api/.env` and fill in:
   ```env
   NODE_ENV=development
   PORT=4000
   CORS_ORIGIN=http://localhost:5173
   SUPABASE_URL=https://<your-project-ref>.supabase.co
   SUPABASE_PUBLISHABLE_KEY=<your-publishable-or-anon-key>
   SUPABASE_SERVICE_ROLE_KEY=<your-service-role-secret-key>
   GOVERNMENT_K_ANONYMITY_MIN=10
   ALLOW_DEV_META_SHELL=true
   ```
3. Verify `.gitignore` keeps `apps/web/.env` and `apps/api/.env` untracked.

## Step 6: Apply Ordered Database Migrations Safely
Open your Supabase Dashboard → **SQL Editor** → **New Query**, and run each migration file **in exact numerical order** (one file per query execution):
1. [0001_initial_schema.sql](./supabase/migrations/0001_initial_schema.sql)
2. [0002_domain_schema_expansion.sql](./supabase/migrations/0002_domain_schema_expansion.sql)
3. [0003_security_rls_and_grants.sql](./supabase/migrations/0003_security_rls_and_grants.sql)
4. [0004_government_privacy_analytics.sql](./supabase/migrations/0004_government_privacy_analytics.sql)

*(Do not skip files or run them out of order. All 4 files are designed for safe sequential execution.)*

## Step 7: Verify the Database Connection
1. Restart your dev server (`npm.cmd run dev`) only after saving `.env` files so Express loads the new variables.
2. In Supabase SQL Editor, run:
   ```sql
   select count(*) as tables_with_rls
   from pg_class c
   join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity = true;
   ```
3. Verify the Overview status card updates from **"Awaiting Live Project Keys"** to **"Client Keys Present"**.
4. Also verify `testSupabaseConnection()` succeeds once `states_districts` is readable via the publishable key.
