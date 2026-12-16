# DEVELOPMENT_ROADMAP — YUVA BHARATH

## Phase 1: Architecture, Compatibility & Foundation Shell (Current — Complete)
- Environment audit (Node v24.18, npm.cmd, Windows Application Control verification)
- Stack selection & sandbox compatibility proof (React 19 + Vite 8 + Tailwind v4 + Express 5)
- Complete architecture, RBAC matrix, PostgreSQL schema, API contracts, and Design System documentation
- Monorepo initialization (`apps/web`, `apps/api`, `packages/shared`, `supabase/migrations`)
- Minimal working application shell with live API health check, Light/Dark theme system, responsive sidebar, and 7-portal route guards
- Verification of dev server, browser rendering, and production build

## Phase 2: Database, Auth & Seven-Role RBAC Core
- Provision Supabase project & run `0001_initial_schema.sql` + RLS policies
- Integrate Supabase Auth (Email + Google OAuth) in `apps/web` & JWT verification in `apps/api`
- Build `/auth/login`, `/auth/register`, role onboarding, and Admin verification queue for Recruiter/Organizer/College/Mentor/Government authorization
- Verify server-side RBAC & RLS isolation with integration tests

## Phase 3: Student Empowerment & AI Career Digital Twin
- Private resume upload to Supabase Storage with signed URLs
- Gemini-powered NLP Resume Parser & ATS Compatibility Analyzer
- AI Career Digital Twin engine, Career Readiness Assessment, and Career Path Simulator
- Skill Gap Identification, Personalized Learning Roadmap, Cover Letter & Portfolio Generator
- Multilingual Voice & AI Career Assistant

## Phase 4: Evidence-Based Skill Verification & QR Trust Layer
- Informed consent workflow + alternative supervised assessment path
- Client-side MediaPipe presence monitoring + tab-switch event telemetry
- Randomized examinations, practical coding sandbox, and AI-generated follow-up viva
- Human review workbench for flagged sessions
- Tamper-evident `skill_badges` + public `/verify/:badgeHash` QR verification portal
- Automatic Digital Twin updates upon badge issuance

## Phase 5: Opportunity Ecosystem & Smart Application Engine
- Unified 10+ category Opportunity Ecosystem (Central/State Govt jobs, Private Software/Non-Software, Internships, Hackathons, Scholarships, Higher Ed, Certifications, Workshops, Mentorship, Practice)
- Explainable AI Opportunity Matching & AI Team Formation
- Smart Application Module: DraftBack recovery, FormReady checker, PrivacySafe PII redaction, Document Conflict & Validity checker, Opportunity Loss Detector, Rejection Recovery Engine, and Fake Opportunity Detector
- Clearly labeled `SIMULATED_ADAPTER` boundaries for external partner APIs pending official credentials

## Phase 6: Recruiter, Organizer, College & Mentor Portals
- **Recruiter:** Company verification, verified talent discovery, AI candidate matching, industry challenges, interviews, hiring feedback, campus drives
- **Organizer:** Multi-round event builder, teams, submissions, judge scoring, leaderboards, verifiable QR certificates
- **College:** Student/department management, placement readiness, institutional skill gaps, training & placement analytics
- **Mentor:** Verification, expertise profiles, AI matching, scheduling, assignments, project evaluation & endorsement

## Phase 7: Government Regional Skill Intelligence & Closed-Loop Training
- Strict zero-PII k-anonymous (`n >= 10`) state & district aggregation pipelines
- Interactive India Skill Heatmap (Recharts + geo-district visualization)
- Regional skill gap vs. industry demand & employment trend analytics
- AI-generated regional training programs, course syllabi, and regional language learning materials
- Government approval workflow, training center allocation, student enrollment, effectiveness & outcome tracking -> closing the loop back to updated Student Digital Twins

## Phase 8: Hardening, Security Audit & Production Deployment
- End-to-end Playwright / API security tests (RBAC bypass attempts, PII leak audits on govt endpoints, rate limit tests)
- Accessibility (WCAG 2.1 AA) and performance optimization
- Vercel + Supabase production deployment via GitHub CI/CD
