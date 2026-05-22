# Architecture Patterns

**Domain:** TikTok Shop Affiliate Analytics Dashboard
**Stack:** Next.js 14 App Router, Supabase, Vercel, Apify, Claude API
**Researched:** 2026-05-21
**Confidence:** HIGH (well-established patterns, official docs align with training data)

---

## System Overview (Text Diagram)

```
┌─────────────────────────────────────────────────────────────────────────┐
│  BROWSER                                                                 │
│  Next.js 14 App Router (React Server Components + Client Islands)        │
│                                                                          │
│  /dashboard    /briefing    /products    /competitors    /settings       │
└───────────────────────────┬─────────────────────────────────────────────┘
                            │ HTTPS (Server Actions / Route Handlers)
┌───────────────────────────▼─────────────────────────────────────────────┐
│  VERCEL EDGE / NODE RUNTIME                                              │
│                                                                          │
│  app/api/                                                                │
│  ├── pipeline/route.ts       ← Cron endpoint (POST, secret-gated)        │
│  ├── accounts/route.ts       ← CRUD                                      │
│  ├── products/route.ts       ← CRUD                                      │
│  ├── videos/route.ts         ← CRUD + filters                            │
│  └── scripts/[id]/route.ts   ← Per-product script fetch                  │
│                                                                          │
│  lib/                                                                    │
│  ├── supabase/               ← Server + browser clients                  │
│  ├── apify.ts                ← Scraper orchestration                     │
│  ├── claude.ts               ← Single nightly analysis call              │
│  └── pipeline.ts             ← Orchestrator: scrape → analyze → write    │
└──────────┬────────────────────────────────────┬─────────────────────────┘
           │ SQL (supabase-js)                   │ HTTP (Apify + Anthropic)
┌──────────▼──────────────┐        ┌─────────────▼────────────────────────┐
│  SUPABASE                │        │  EXTERNAL APIS                       │
│                          │        │                                      │
│  PostgreSQL              │        │  Apify Cloud                         │
│  ├── accounts            │        │  ├── clockworks/tiktok-scraper       │
│  ├── videos              │        │  └── apify/tiktok-hashtag-scraper    │
│  ├── products            │        │                                      │
│  ├── competitor_videos   │        │  Anthropic Claude API                │
│  ├── scripts             │        │  └── claude-sonnet-4-20250514        │
│  ├── briefings           │        │      (one call/night, max 4k tokens) │
│  └── pipeline_runs       │        │                                      │
│                          │        └──────────────────────────────────────┘
│  Supabase Auth           │
│  └── Single user         │
│      email/password      │
└──────────────────────────┘

Vercel Cron: 06:00 UTC (11 PM MST) → POST /api/pipeline
```

---

## Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **Next.js App Router pages** | Render dashboard views; fetch data server-side at request time | Supabase (server client), API route handlers |
| **React Server Components (RSC)** | Data-fetching page shells; no client JS bundle cost | Supabase server client directly |
| **Client Components ("islands")** | Interactive UI: charts, modals, forms, manual pipeline trigger | API route handlers via fetch/SWR |
| **Route Handlers (`app/api/`)** | REST endpoints for CRUD and pipeline trigger | Supabase server client, `lib/pipeline.ts` |
| **`lib/pipeline.ts`** | Orchestrates the nightly pipeline; called from cron route | `lib/apify.ts`, `lib/claude.ts`, Supabase |
| **`lib/apify.ts`** | Calls Apify actors, transforms raw scrape results | Apify Cloud API |
| **`lib/claude.ts`** | Assembles prompt, calls Claude, parses structured JSON response | Anthropic API |
| **`lib/supabase/server.ts`** | Supabase SSR client (cookies-based auth) | Supabase PostgreSQL + Auth |
| **`lib/supabase/client.ts`** | Supabase browser client (for client components) | Supabase PostgreSQL |
| **Vercel Cron** | Fires POST to `/api/pipeline` at 06:00 UTC | Route handler |
| **Supabase Auth** | Session management, middleware-enforced auth | Next.js middleware |
| **`middleware.ts`** | Intercepts all requests, validates session, redirects to `/login` | Supabase Auth |

---

## Nightly Pipeline Data Flow

```
06:00 UTC
    │
    ▼
Vercel Cron → POST /api/pipeline
    │  (validates CRON_SECRET header)
    │
    ▼
lib/pipeline.ts: orchestrate()
    │
    ├─ 1. Write pipeline_runs row (status: "running")
    │
    ├─ 2. lib/apify.ts: scrapeOwnAccounts()
    │      └── Calls clockworks/tiktok-scraper for each account in `accounts` table
    │          Returns: raw video objects (views, likes, shares, comments, timestamp)
    │
    ├─ 3. lib/apify.ts: scrapeCompetitors()
    │      └── Calls clockworks/tiktok-scraper for competitor handles
    │          + apify/tiktok-hashtag-scraper for tracked hashtags
    │          Returns: raw competitor video objects
    │
    ├─ 4. supabase: upsert into `videos` and `competitor_videos`
    │      (upsert by tiktok_video_id to avoid duplicates)
    │
    ├─ 5. lib/claude.ts: analyze()
    │      └── Reads last 7 days from videos + competitor_videos
    │          Builds a single consolidated prompt
    │          Calls claude-sonnet (1 API call, max 4k output tokens)
    │          Parses structured JSON from response:
    │          {
    │            briefing: { wins, opportunities, warnings, filming_schedule },
    │            scripts: [ { product_id, hook, body, cta, hashtags } ]
    │          }
    │
    ├─ 6. supabase: upsert into `briefings` (date-keyed, one row per day)
    │
    ├─ 7. supabase: upsert into `scripts` (product_id-keyed, one row per product)
    │
    └─ 8. Update pipeline_runs row (status: "success" | "error", completed_at)
```

**Error handling:** Any step failure updates pipeline_runs to `status: "error"` with `error_message`. The dashboard surfaces the last pipeline run status. No retries are automatic — the Settings page provides a manual trigger.

---

## Frontend Page → Data Source Mapping

| Page | Data Source | Render Strategy |
|------|-------------|-----------------|
| `/dashboard` | `videos` (aggregated KPIs), `pipeline_runs` (last run status) | RSC — server fetch |
| `/briefing` | `briefings` (today's date) | RSC — server fetch |
| `/products` | `products` (with script count) | RSC — server fetch |
| `/products/[id]` | `products`, `scripts`, `competitor_videos` (filtered) | RSC — server fetch |
| `/competitors` | `competitor_videos` (grouped by handle/hashtag) | RSC — server fetch |
| `/settings` | `accounts`, `pipeline_runs` | RSC + Client (manual trigger button) |
| `/login` | Supabase Auth | Client Component |

**Rule:** Default to RSC. Reach for a Client Component only when interactivity is required (charts that need animation, forms with controlled inputs, the pipeline trigger button).

---

## Supabase Auth Flow

```
Request → middleware.ts
    │
    ├── createServerClient (reads cookies)
    ├── supabase.auth.getSession()
    │
    ├── session valid? → pass through
    └── no session?   → redirect to /login

/login page
    └── Client Component: supabase.auth.signInWithPassword()
        └── On success → router.push('/dashboard')
```

Supabase SSR package (`@supabase/ssr`) handles cookie-based session refresh automatically. The server client in `lib/supabase/server.ts` must use `cookies()` from `next/headers`.

---

## Suggested File / Folder Structure

```
TTAnalyticDash/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx                  ← Client Component, auth form
│   ├── (dashboard)/                      ← Route group (shares layout)
│   │   ├── layout.tsx                    ← Sidebar + nav shell
│   │   ├── dashboard/
│   │   │   └── page.tsx                  ← RSC: KPI cards, charts
│   │   ├── briefing/
│   │   │   └── page.tsx                  ← RSC: morning briefing
│   │   ├── products/
│   │   │   ├── page.tsx                  ← RSC: product list
│   │   │   └── [id]/
│   │   │       └── page.tsx              ← RSC: product detail + script
│   │   ├── competitors/
│   │   │   └── page.tsx                  ← RSC: competitor video feed
│   │   └── settings/
│   │       └── page.tsx                  ← RSC shell + Client trigger button
│   ├── api/
│   │   ├── pipeline/
│   │   │   └── route.ts                  ← POST (cron + manual trigger)
│   │   ├── accounts/
│   │   │   └── route.ts                  ← GET, POST, PATCH, DELETE
│   │   ├── products/
│   │   │   └── route.ts                  ← GET, POST, PATCH, DELETE
│   │   ├── videos/
│   │   │   └── route.ts                  ← GET (filtered)
│   │   └── scripts/
│   │       └── [id]/
│   │           └── route.ts              ← GET by product_id
│   ├── layout.tsx                        ← Root layout (fonts, theme)
│   └── globals.css                       ← Tailwind base + CSS vars
│
├── components/
│   ├── ui/                               ← shadcn/ui primitives (generated)
│   ├── charts/                           ← Recharts wrappers (Client Components)
│   │   ├── PerformanceTrendChart.tsx
│   │   └── ProductBreakdownChart.tsx
│   ├── dashboard/
│   │   ├── KpiCard.tsx
│   │   └── PipelineStatus.tsx
│   ├── briefing/
│   │   └── BriefingCard.tsx
│   ├── products/
│   │   ├── ProductCard.tsx
│   │   └── ScriptPanel.tsx
│   └── shared/
│       ├── Sidebar.tsx
│       ├── EmptyState.tsx
│       └── LoadingSkeleton.tsx
│
├── lib/
│   ├── supabase/
│   │   ├── server.ts                     ← createServerClient (SSR, cookies)
│   │   └── client.ts                     ← createBrowserClient (Client Components)
│   ├── apify.ts                          ← Apify actor calls + response parsing
│   ├── claude.ts                         ← Prompt builder + Claude API call
│   ├── pipeline.ts                       ← Pipeline orchestrator
│   └── utils.ts                          ← Shared helpers (date, format)
│
├── types/
│   └── database.ts                       ← Supabase generated types (supabase gen types)
│
├── middleware.ts                         ← Auth guard (all routes except /login)
├── vercel.json                           ← Cron job definition
├── .env.local                            ← Secrets (never committed)
└── tailwind.config.ts                    ← Theme tokens (colors, fonts)
```

---

## Vercel Cron Configuration

`vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/pipeline",
      "schedule": "0 6 * * *"
    }
  ]
}
```

`app/api/pipeline/route.ts` must validate the `CRON_SECRET`:
```typescript
// Vercel sets Authorization: Bearer <CRON_SECRET> on cron-initiated requests
const authHeader = request.headers.get('authorization');
if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
  return new Response('Unauthorized', { status: 401 });
}
```

This same route handles the manual trigger from Settings — the Settings page client component sends the same POST with the same secret (stored safely server-side, proxied through the route).

---

## Suggested Build Order

Dependencies drive the order. Lower phases must be complete before higher ones can use their outputs.

| Phase | What Gets Built | Why This Order |
|-------|-----------------|----------------|
| **1. Foundation** | Supabase project + schema, Next.js scaffolding, auth (middleware + login page), layout shell | Everything else depends on DB schema and auth being in place |
| **2. Data pipeline** | `lib/apify.ts`, `lib/claude.ts`, `lib/pipeline.ts`, `/api/pipeline` route, `vercel.json` cron, `pipeline_runs` tracking | Data must exist before any dashboard view is meaningful |
| **3. Core dashboard** | `/dashboard` (KPI cards, trend charts), `/briefing` (morning briefing view) | Primary daily-use pages; depend on `videos` and `briefings` data |
| **4. Products + Scripts** | `/products` list and `[id]` detail, `/api/products`, `ScriptPanel` component | Depends on `scripts` being populated by pipeline |
| **5. Competitor research** | `/competitors` feed, competitor video UI | Depends on `competitor_videos` being populated by pipeline |
| **6. Settings + polish** | `/settings` (accounts CRUD, manual trigger), empty states, responsive layout, dark theme refinement | Best done last when all data shapes are known |

**Key dependency chain:**
```
Schema → Auth → Pipeline → Dashboard views → Product views → Competitor views → Settings
```

Do not build UI for a feature until the data that backs it is flowing — empty states are acceptable, but building charts before you know the real data shape causes rework.

---

## Architectural Decisions and Rationale

| Decision | Rationale |
|----------|-----------|
| RSC-first, Client Components only for interactivity | RSC reduces JS bundle; data fetching at the server eliminates client-side loading states for read-only views |
| Route group `(dashboard)` for shared layout | Keeps layout colocated; `/login` gets a separate layout without sidebar |
| Single Claude call per night | Cost control; batch analysis is more coherent than per-request calls |
| Upsert by `tiktok_video_id` | Idempotent pipeline re-runs; safe to re-trigger manually without creating duplicates |
| `pipeline_runs` table | Gives the dashboard a live status indicator and a history of run health without needing external monitoring |
| Supabase SSR client via `@supabase/ssr` | Official Anthropic-recommended pattern for Next.js App Router; handles cookie rotation automatically |
| `CRON_SECRET` header validation | Prevents unauthorized pipeline triggers from public internet |

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Direct DB calls from Client Components
**What:** Importing supabase client in a `'use client'` component and querying the DB directly in a `useEffect`.
**Why bad:** Exposes service role key risk, bypasses RLS in complex apps, breaks the RSC mental model.
**Instead:** Client components call route handlers (`/api/...`); RSC pages call the server client directly.

### Anti-Pattern 2: Calling Claude on every page load
**What:** Triggering a Claude API call when a user navigates to `/briefing`.
**Why bad:** Latency, cost explosion, rate limits. Explicitly out of scope per PROJECT.md.
**Instead:** All Claude calls happen only in the nightly pipeline. The briefing page reads pre-computed rows from `briefings`.

### Anti-Pattern 3: Storing secrets in Client Components
**What:** Passing `ANTHROPIC_API_KEY` or `APIFY_TOKEN` as props to client components or exposing via `NEXT_PUBLIC_` prefix.
**Why bad:** Exposes keys in browser JS bundle.
**Instead:** All secret usage stays in route handlers and `lib/` server-only modules.

### Anti-Pattern 4: Monolithic pipeline function
**What:** One massive async function in `route.ts` doing scrape + analyze + write.
**Why bad:** Hard to test, debug, or partially re-run; timeouts on Vercel serverless.
**Instead:** `pipeline.ts` orchestrates discrete steps (`scrapeOwn`, `scrapeCompetitors`, `analyze`, `writeBriefing`, `writeScripts`). Each step is independently testable.

### Anti-Pattern 5: Schema changes without migration files
**What:** Using Supabase dashboard SQL editor for ad-hoc schema changes in production.
**Why bad:** Schema diverges from code; impossible to reproduce in a fresh environment.
**Instead:** All schema changes via `supabase/migrations/` files tracked in git.

---

## Scalability Notes

This is a single-user app — scalability is not a near-term concern. However:

| Concern | Current approach | If it becomes a problem |
|---------|-----------------|------------------------|
| Vercel serverless timeout (60s default, 300s max) | Pipeline must complete within Vercel's max execution time | Move pipeline to a Supabase Edge Function or a dedicated worker |
| Claude token budget | 4000 tokens/night is tight if video volume grows | Summarize inputs before sending; paginate briefings |
| Apify actor costs | Pay-per-result; scope scrapes to the last 24 hours | Add `publishedAfter` date filter to actor inputs |
| Supabase row growth | `videos` and `competitor_videos` will grow unbounded | Add a monthly archival job or a `created_at` retention policy |

---

## Sources

- Next.js 14 App Router documentation: https://nextjs.org/docs/app
- Supabase SSR with Next.js App Router: https://supabase.com/docs/guides/auth/server-side/nextjs
- Vercel Cron Jobs: https://vercel.com/docs/cron-jobs
- `@supabase/ssr` package (official Next.js integration): https://github.com/supabase/ssr
- Confidence: HIGH for Next.js App Router patterns (stable since v13.4); HIGH for Supabase SSR client pattern; HIGH for Vercel cron configuration.
