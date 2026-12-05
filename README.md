# CrisisSense — AI Emergency Triage Command Center

> **Prototype Disclaimer:** CrisisSense is a decision-support prototype, **not** an operational emergency dispatch service. It does not perform automatic emergency dispatch, autonomous rescue decisions, or guarantee extraction accuracy.

## 1. Product Overview

CrisisSense converts unstructured, multilingual citizen emergency messages (English, Hindi, Bengali, Romanized Bengali / Banglish, Romanized Hindi / Hinglish, mixed-language, typos, and incomplete reports) into a prioritized, explainable, human-verifiable incident queue.

Core principle:
> *Every report deserves attention. Every decision deserves evidence. Every uncertain fact deserves human verification.*

## 2. Architecture

```mermaid
flowchart LR
  Citizen["Citizen Message / Voice / Bulk Import"] --> API["Next.js Route Handler (/api/extract)"]
  API --> Stage1["Stage 1: Gemini Extractor (Zod Validated)"]
  Stage1 --> Stage2["Stage 2: Deterministic Prioritizer"]
  Stage2 --> Stage3["Stage 3: Deduplicator (Location Safety Gate)"]
  Stage3 --> Stage4["Stage 4: Resource Planner (Suggestions Only)"]
  Stage4 --> Stage5["Stage 5: Auditor (Traceability & Injection Check)"]
  Stage5 --> Queue["Human Verification Queue & MapLibre Verified Pins"]
```

## 3. Technology Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide React, Motion for React, Recharts
- **Backend & AI:** Next.js Route Handlers, Zod v4, `@google/genai` (server-side only), versioned prompts, deterministic safety & priority rules
- **Database & Offline:** Supabase PostgreSQL + Auth + Realtime + RLS (`supabase/migrations/001_initial_schema.sql`), IndexedDB offline draft queue
- **Maps:** MapLibre GL JS with OpenStreetMap tiles (strictly `operator_verified` pins only)
- **Testing:** Vitest, React Testing Library, Playwright

## 4. Installation & Local Setup

```bash
npm install
cp .env.example .env.local
# Fill in GEMINI_API_KEY and Supabase credentials in .env.local
npm run dev
```

## 5. Environment Variables

See `.env.example` (never commit `.env` or `.env.local`):
- `GEMINI_API_KEY` — Server-only Google Gemini API key
- `GEMINI_MODEL` — Default `gemini-2.5-flash`
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only service role key
- `RATE_LIMIT_MAX_REQUESTS` / `RATE_LIMIT_WINDOW_MS` — API rate limiting

## 6. Database Schema

The normalized PostgreSQL schema with Row Level Security (RLS) policies is located at [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql). It defines `operator_roles`, `profiles`, `reports`, `incidents`, `incident_reports`, `incident_events`, `prompt_versions`, `extraction_runs`, `verification_actions`, `duplicate_candidates`, `resource_inventory`, `resource_recommendations`, `simulation_sessions`, `simulation_events`, `evaluation_runs`, and `audit_logs`.

## 7. AI Pipeline & Prompt Versioning

Prompts are modularly versioned in `src/lib/ai/prompts.ts`. Every extraction run enforces:
- Immutable preservation of `original_message`
- `null` for unknown numerical counts (never `0` as a substitute)
- No invented locations or self-verified coordinates
- Prompt-injection detection treating citizen text strictly as untrusted data
- Deterministic priority scoring that never downgrades emergencies due to missing locations

## 8. Security Decisions

- Server-only Gemini credentials; no secrets exposed to browser bundles
- Zod validation on all API inputs and AI outputs
- PII masking (phone numbers, emails, 12-digit IDs) in operator-facing views
- HTML angle-bracket sanitization and plain-text React rendering (XSS protection)
- In-memory rate limiting on `/api/extract`
- Circuit breaker + timeout + bounded retries on Gemini calls with manual fallback queue

## 9. Testing

```bash
npm run typecheck
npm test
npm run build
```

## 10. Simulation Mode ("Simulate Night")

The Simulation Lab (`/simulation`) replays synthetic multilingual disaster scenarios (`severe_flooding`, `cyclone_landfall`, `urban_fire`, `earthquake`) with `is_simulation: true`, strictly separated from operational records.

## 11. Deployment (Vercel + Supabase)

1. Apply `supabase/migrations/001_initial_schema.sql` to your Supabase project.
2. Push this repository to GitHub.
3. Import into Vercel and configure the environment variables from `.env.example`.

## 12. Prototype Limitations

- When `NEXT_PUBLIC_SUPABASE_URL` is not configured, the app runs against an in-memory server prototype store plus IndexedDB offline drafts; data resets on server restart.
- When `GEMINI_API_KEY` is not configured, live intake routes reports to the `ai_failed` manual triage queue without fabricating AI extractions, while the Simulation Lab uses a labelled deterministic parser for offline replay.
