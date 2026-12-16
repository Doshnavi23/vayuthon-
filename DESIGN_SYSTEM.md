# DESIGN_SYSTEM — YUVA BHARATH UI/UX Specification

## 1. Visual Identity & Color Architecture

YUVA BHARATH conveys institutional trust (suitable for colleges and government officials), technical sharpness (for engineers and recruiters), and encouraging clarity (for students across India).

### Brand Palette
- **Foundation:** Crisp White (`#FFFFFF` / `#F8FAFC`) in Light Mode; Deep Navy (`#071024` / `#0B1736`) in Dark Mode
- **Primary Accent — Deep Navy:** `#0F1F4B` (brand anchors, primary dark headers, structural authority)
- **Action Accent — Royal Blue:** `#1D4ED8` / `#2563EB` (primary CTAs, active navigation indicators, focus rings)
- **Intelligence Accent — Teal:** `#0D9488` / `#14B8A6` (verified skill badges, AI Digital Twin progress, regional readiness indicators)

### Semantic Status Tokens
- **Success / Verified:** `#0F766E` / `#10B981` (text/icon paired with soft `#ECFDF5` or `#064E3B/40` surface)
- **Warning / Review:** `#B45309` / `#F59E0B`
- **Danger / Fraud / Error:** `#BE123C` / `#EF4444`
- **Neutral Borders:** `#E2E8F0` (Light) / `#1E293B` (Dark)

### Design Guardrails (Strictly Enforced)
- No excessive decorative gradients or neon glassmorphism
- Clean solid surfaces with 1px hairline borders (`border-slate-200 dark:border-slate-800`) and subtle elevation
- No oversized hero display typography (capped scale with strong typographic hierarchy)
- No fake KPIs, hardcoded placeholder numbers, or dead buttons
- Every view implements explicit **Loading**, **Empty**, and **Error** states

---

## 2. Typography

- **Primary UI Sans:** `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Technical / Monospace:** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` (used for badge hashes, state/district codes, API endpoints, and code assessments)
- **Scale:**
  - Page Title: `1.5rem` (`24px`), `font-semibold`, tight tracking (`-0.02em`)
  - Section Heading: `1.125rem` (`18px`), `font-semibold`
  - Card Title: `0.9375rem` (`15px`), `font-semibold`
  - Body: `0.875rem` (`14px`), line-height `1.5`
  - Micro / Meta Label: `0.75rem` (`12px`), `font-medium`

---

## 3. Layout & Navigation Shell

- **Desktop (`>= 1024px`):** Fixed 256px left sidebar (collapsible to 72px icon rail) + sticky 60px top utility bar + scrollable max-width (`1360px`) content canvas.
- **Mobile (`< 1024px`):** Top header with accessible slide-over navigation drawer (`aria-modal`, Escape-to-close, focus management).
- **Top Bar Contents:**
  - Current Workspace / Portal Context Indicator
  - Live API Connectivity Status Pill
  - Accessible Light / Dark Theme Toggle (persisted in `localStorage` + respects `prefers-color-scheme`)
  - Auth / Portal Entry Link

---

## 4. Accessibility Standards (WCAG 2.1 AA)

- Minimum `4.5:1` contrast ratio for all body text and `3:1` for interactive borders/icons
- Visible keyboard focus rings (`focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2`)
- All icon-only buttons carry `aria-label`
- Form controls use explicit `<label htmlFor>`, `aria-describedby` for validation errors, and `aria-invalid`
- Respects `prefers-reduced-motion` for transitions
