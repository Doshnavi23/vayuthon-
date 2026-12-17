# GEMINI_INTEGRATION_REPORT — YUVA BHARATH

**Date:** 2026-12-17

## Live Gemini Configuration
- **Model:** `gemini-3.5-flash-lite` (`GEMINI_API_KEY` configured in `apps/api/.env`).
- **Endpoint:** `POST /workflows/ai-assist` returning `{ mode: "gemini_live" | "rule_based_fallback", model, reply }`.
- **Connected Modules:** `FloatingAiAssistant.tsx`, `LearningRoadmap.tsx`, `MockInterview.tsx`.
- **Deterministic Boundaries:** ATS scoring (`ResumeCenter.tsx`), Career Digital Twin readiness (`CareerDigitalTwin.tsx`), and Smart Opportunity Matching (`SmartMatching.tsx`) remain 100% deterministic.
