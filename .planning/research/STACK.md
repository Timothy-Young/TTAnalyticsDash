# Technology Stack: TikTok Co-Pilot

**Project:** TikTok Shop Affiliate Analytics Dashboard
**Researched:** 2026-05-21
**Overall confidence:** HIGH (all versions verified against npm registry live data)

---

## Stack Decision Context

The core technology choices are pre-decided. This document focuses on:
- Exact current versions (verified from npm registry 2026-05-21)
- Integration patterns between the chosen technologies
- Configuration gotchas specific to this stack combination
- Supporting library recommendations within the constraints

---

## Core Framework Layer

### Next.js

| Item | Value |
|------|-------|
| Package | `next` |
| **Pinned version** | `14.2.35` (latest v14 stable — tag `next-14`) |
| **Current latest** | `16.2.6` — do NOT upgrade, project spec locks to v14 |
| App Router | Yes — use exclusively, no Pages Router |
| Runtime | Node.js (not Edge) — required for Apify client and Claude SDK |

**Why stay on 14, not 15/16:** The project spec explicitly requires v14. Next.js 15 changed the caching semantics (`fetch` is no longer cached by default), `use cache` is a new directive, and the App Router breaking changes require migration work. For a greenfield project locked to v14 by spec, use `14.2.35` and do not drift.

**Critical gotcha — Route Handler runtime:** Vercel cron routes (the nightly pipeline) run as Node.js Route Handlers (`app/api/pipeline/nightly/route.ts`). Do NOT add `export const runtime = 'edge'` to any route that uses `apify-client` or `@anthropic-ai/sdk` — both require Node.js APIs not available in the Edge runtime.

**Critical gotcha — Vercel function timeout:** The nightly pipeline calls Apify (which may take 60-300 seconds to complete) and Claude. Default Vercel function timeout is 10 seconds on Hobby, 300 seconds on Pro. Use a fire-and-forget pattern: the cron route kicks off the Apify actor run, stores a `run_id`, and a polling mechanism checks completion. Do NOT await the full Apify run synchronously in the route handler.

```typescript
// vercel.json — cron job definition
{
  "crons": [
    {
      "path": "/api/pipeline/nightly",
      "schedule": "0 4 * * *"
    }
  ]
}
```

**Confidence:** HIGH — npm registry confirmed, Vercel docs pattern is well-established.

---

## UI Layer

### Tailwind CSS

| Item | Value |
|------|-------|
| Package | `tailwindcss` |
| **Pinned version** | `3.4.19` (v3 LTS — tag `next`) |
| **Do NOT use** | `4.3.0` (v4 latest) |

**Why v3 not v4:** Tailwind v4 is a complete rewrite with a new CSS-first configuration (`@theme` directive, no `tailwind.config.js`). shadcn/ui as of 2026-05-21 is designed around Tailwind v3. The shadcn CLI (`shadcn@4.8.0`) installs v3 components. Using v4 with shadcn requires manual migration of all component CSS variables and breaks the CLI workflow. For this project, pin to v3.

```bash
npm install tailwindcss@3.4.19 postcss autoprefixer
```

**Confidence:** HIGH — npm dist-tags confirm v3.4.19 is the `next` (v3 LTS) tag; shadcn version pattern requires v3.

### shadcn/ui

| Item | Value |
|------|-------|
| CLI package | `shadcn` |
| **CLI version** | `4.8.0` |
| Component registry | `https://ui.shadcn.com/r` |
| Style | `new-york` (more refined, better for dark theme) |
| Base color | `zinc` (pairs well with the custom coral accent `#FF4D6D`) |

**Why new-york style:** The project requires a premium editorial dark theme. The `new-york` style has tighter spacing, sharper borders, and a more refined aesthetic than the `default` style — it's the better fit for a pro creator tool.

**Component priorities for this project:**
- `card`, `table`, `badge` — data display
- `dialog`, `sheet` — forms and modals
- `chart` (recharts wrapper) — built into shadcn v4+
- `button`, `input`, `form` — CRUD interactions
- `separator`, `skeleton` — polish and loading states

```bash
npx shadcn@4.8.0 init
npx shadcn@4.8.0 add card table badge dialog button input form
```

**Confidence:** HIGH — version verified from npm registry.

### Supporting UI Libraries

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| `lucide-react` | `1.16.0` | Icons | shadcn/ui default icon set, consistent style |
| `class-variance-authority` | `0.7.1` | Component variants | Required by shadcn/ui components |
| `tailwind-merge` | `3.6.0` | Class merging | Required by shadcn/ui `cn()` utility |
| `clsx` | latest | Conditional classes | Paired with tailwind-merge in `cn()` |
| `recharts` | `3.8.1` | Charts | Project spec; supports React 18/19 |

**recharts gotcha:** recharts v3 requires wrapping charts in a `ResponsiveContainer` to handle SSR. Since Next.js App Router server components can't use recharts directly (it's a client library), mark chart components with `'use client'` and import them dynamically:

```typescript
// app/dashboard/page.tsx (Server Component)
import dynamic from 'next/dynamic'
const PerformanceChart = dynamic(() => import('@/components/charts/PerformanceChart'), {
  ssr: false,
  loading: () => <Skeleton className="h-64 w-full" />
})
```

**Confidence:** HIGH — versions from npm registry; pattern is standard Next.js.

---

## Data Layer

### Supabase

| Item | Value |
|------|-------|
| Client package | `@supabase/supabase-js` `2.106.1` |
| SSR package | `@supabase/ssr` `0.10.3` |
| Peer requirement | `@supabase/ssr` requires `@supabase/supabase-js ^2.105.3` |

**Three client types — use the right one per context:**

```typescript
// 1. Server Components & Route Handlers (reads session from cookies)
// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options))
        },
      },
    }
  )
}

// 2. Middleware (refreshes auth session)
// middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options))
        },
      },
    }
  )
  await supabase.auth.getUser()  // Critical: refreshes session
  return supabaseResponse
}

// 3. Client Components (browser only)
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

**Critical gotcha — NEVER use `createClient` from `@supabase/supabase-js` directly** in server components. It creates a stateless client with no cookie awareness, breaking auth session management. Always use `@supabase/ssr`'s `createServerClient` on the server.

**Critical gotcha — Middleware must refresh the session.** Without `await supabase.auth.getUser()` in middleware, JWTs expire silently and users get logged out mid-session.

**Auth pattern for single-user app:** Since this is a single-user app, the auth flow is:
1. Public: `/login` only
2. Protected: everything else behind middleware check
3. No sign-up route needed — seed the user manually via Supabase Dashboard

**Environment variables:**
```
NEXT_PUBLIC_SUPABASE_URL=       # Public — goes to browser
NEXT_PUBLIC_SUPABASE_ANON_KEY=  # Public — goes to browser (RLS enforces access)
SUPABASE_SERVICE_ROLE_KEY=      # Private — server/pipeline only, bypasses RLS
```

The nightly pipeline route handler must use the `SUPABASE_SERVICE_ROLE_KEY` (service role client) to write data, since it runs without a user session.

**Confidence:** HIGH — package versions from npm registry; auth patterns from @supabase/ssr official package documentation structure.

---

## AI Integration Layer

### Anthropic Claude API

| Item | Value |
|------|-------|
| Package | `@anthropic-ai/sdk` |
| **Version** | `0.98.0` |
| Model | `claude-sonnet-4-20250514` (as specified) |
| Max tokens | `4000` (project budget constraint) |
| Usage context | Server-only, nightly pipeline route handler |

**Integration pattern:**

```typescript
// lib/ai/analyze.ts
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,  // Never expose to browser
})

export async function runNightlyAnalysis(data: PipelineData): Promise<AnalysisResult> {
  const message = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4000,
    messages: [
      {
        role: 'user',
        content: buildAnalysisPrompt(data),
      }
    ],
  })

  // message.content[0].type === 'text'
  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return parseAnalysisResponse(text)
}
```

**Design constraint — one call per night:** Structure the prompt to get ALL analysis in a single call: briefing, script suggestions, competitor patterns, and opportunities. Use a structured JSON output format in the prompt so `parseAnalysisResponse()` can reliably extract sections.

**Prompt engineering pattern for structured output:**
```typescript
// Request JSON in the prompt, parse response
// Wrap in try/catch — model occasionally produces malformed JSON
// Store raw response in DB alongside parsed version for debugging
```

**What NOT to do:**
- Do not stream responses for the nightly job (no user waiting, streaming adds complexity)
- Do not call Claude from client components (exposes API key, violates architecture)
- Do not use tool use / function calling — overkill for structured text output
- Do not exceed 4000 max_tokens — cost control per spec

**Confidence:** HIGH — version from npm registry; API shape is stable and documented.

---

## Data Pipeline Layer

### Apify

| Item | Value |
|------|-------|
| Package | `apify-client` |
| **Version** | `2.23.3` |
| Actors | `clockworks/tiktok-scraper`, `apify/tiktok-hashtag-scraper` |
| Usage context | Server-only, nightly pipeline route handler |

**Integration pattern — fire-and-poll (avoids Vercel timeout):**

```typescript
// lib/apify/client.ts
import { ApifyClient } from 'apify-client'

const client = new ApifyClient({ token: process.env.APIFY_API_TOKEN })

// Step 1: Start actor run (returns immediately)
export async function startTikTokScrape(actorId: string, input: object) {
  const run = await client.actor(actorId).start(input)
  return run.id  // Store this in DB
}

// Step 2: Wait for completion (called by a separate polling route or webhook)
export async function waitForRun(runId: string) {
  const run = await client.run(runId).waitForFinish({ waitSecs: 120 })
  return run
}

// Step 3: Fetch dataset items
export async function getRunResults(defaultDatasetId: string) {
  const { items } = await client.dataset(defaultDatasetId).listItems()
  return items
}
```

**Actor input for `clockworks/tiktok-scraper`:**
```typescript
{
  profiles: ['@username'],
  resultsPerPage: 50,
  shouldDownloadVideos: false,
  shouldDownloadCovers: false,
  shouldDownloadSubtitles: false,
}
```

**Critical gotcha — Apify actor run duration:** TikTok scraping actors take 60-300+ seconds. The Vercel cron route must NOT await completion synchronously. Pattern: cron triggers start → stores `run_id` in DB → a second cron (or Apify webhook) triggers result collection and Claude analysis after the run completes.

**Alternative simpler pattern:** Use Apify's `.call()` method which waits for completion, but set this route's Vercel max duration to 300s. This requires Vercel Pro plan.

**Webhook pattern (recommended):**
1. Cron at `0 4 * * *` → starts actor runs → returns immediately
2. Apify webhook on run completion → calls `/api/pipeline/complete?runId=xxx&secret=...`
3. `/api/pipeline/complete` → fetches results, runs Claude, stores analysis

**Environment variables:**
```
APIFY_API_TOKEN=        # Private — server only
PIPELINE_SECRET=        # Webhook verification secret
```

**Confidence:** HIGH — version from npm registry; Apify client API is well-established.

---

## Hosting Layer

### Vercel

| Item | Value |
|------|-------|
| Plan | Pro recommended (300s function timeout needed for pipeline) |
| Cron | Defined in `vercel.json`, free on Pro |
| Node.js runtime | 20.x (current Vercel default for Next.js 14) |

**`vercel.json` configuration:**
```json
{
  "crons": [
    {
      "path": "/api/pipeline/nightly",
      "schedule": "0 4 * * *"
    }
  ],
  "functions": {
    "app/api/pipeline/**": {
      "maxDuration": 300
    }
  }
}
```

**Critical gotcha — Cron security:** Vercel cron jobs are authenticated with a `CRON_SECRET` header. Verify it in your route handler:
```typescript
// app/api/pipeline/nightly/route.ts
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response('Unauthorized', { status: 401 })
  }
  // ... pipeline logic
}
```
Also protect the manual trigger endpoint from Settings with the same pattern (pass the secret from the client via a signed server action instead).

**Confidence:** MEDIUM — Vercel cron config is documented; 300s timeout limit on Pro is well-known; exact `maxDuration` syntax verified against known Vercel config patterns.

---

## Validation and Type Safety

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| `typescript` | `5.x` (bundled with Next.js) | Type safety | Required |
| `zod` | `4.4.3` | Runtime validation | Validate Apify payloads, Claude JSON responses, API inputs |

**Where Zod is essential for this project:**
1. Parsing Claude's JSON response (it can be malformed — always validate)
2. Validating Apify actor output items before DB insert
3. API route input validation (product CRUD endpoints)

```typescript
// lib/ai/schema.ts
import { z } from 'zod'

export const NightlyAnalysisSchema = z.object({
  briefing: z.string(),
  opportunities: z.array(z.object({
    productId: z.string(),
    hook: z.string(),
    priority: z.enum(['high', 'medium', 'low']),
  })),
  warnings: z.array(z.string()),
  filmingSchedule: z.array(z.object({
    slot: z.string(),
    productId: z.string(),
    scriptHook: z.string(),
  })),
})
```

**Confidence:** HIGH — version from npm registry; Zod for Claude response parsing is a standard pattern.

---

## Development Tooling

| Tool | Version/Config | Purpose |
|------|---------------|---------|
| TypeScript | `5.x` (Next.js bundled) | Type safety |
| ESLint | `next/core-web-vitals` config | Linting |
| Prettier | Latest | Formatting |
| `date-fns` | `4.2.1` | Date formatting for analytics UI |

**`date-fns` note:** v4 is a major rewrite with ESM-only build and full TypeScript. It's compatible with Next.js App Router. Use it for formatting video publish dates, pipeline run timestamps, and trending period displays.

---

## Alternatives Considered and Rejected

| Category | Recommended | Rejected | Why Rejected |
|----------|-------------|----------|--------------|
| CSS framework | Tailwind CSS v3 | Tailwind v4 | shadcn/ui not compatible with v4 yet |
| Charts | recharts `3.8.1` | Chart.js, Victory | Project spec; recharts has shadcn/ui integration built in |
| State management | React server components + minimal `useState` | Redux, Zustand | Unnecessary — app is mostly read-only display of pre-analyzed data |
| Data fetching | Next.js `fetch` in server components | TanStack Query | TanStack Query adds complexity; server components handle data fetching; the app is read-only |
| Pipeline orchestration | Vercel cron + Apify webhooks | Bull/BullMQ, Inngest | No need for queue infrastructure on a single nightly job |
| DB access | Supabase client | Prisma, Drizzle | Supabase client is sufficient; adding an ORM layer on top of Supabase is unnecessary |

---

## Exact Package Installation

```bash
# Initialize Next.js 14
npx create-next-app@14.2.35 . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"

# Note: create-next-app will install Tailwind v3; verify it didn't pull v4
npm install tailwindcss@3.4.19

# Supabase
npm install @supabase/supabase-js@2.106.1 @supabase/ssr@0.10.3

# Apify
npm install apify-client@2.23.3

# Claude
npm install @anthropic-ai/sdk@0.98.0

# UI dependencies
npm install lucide-react@1.16.0 class-variance-authority@0.7.1 tailwind-merge@3.6.0 clsx recharts@3.8.1

# Validation + utilities
npm install zod@4.4.3 date-fns@4.2.1

# shadcn/ui (run after above)
npx shadcn@4.8.0 init
```

---

## Environment Variables Checklist

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=      # Never prefix with NEXT_PUBLIC_
ANTHROPIC_API_KEY=              # Never prefix with NEXT_PUBLIC_
APIFY_API_TOKEN=                # Never prefix with NEXT_PUBLIC_
CRON_SECRET=                    # Vercel auto-injects this; add manually for local testing
PIPELINE_SECRET=                # Your own webhook verification secret
```

**Gotcha:** Any variable without `NEXT_PUBLIC_` prefix is server-only. The pipeline, Claude, and Apify keys must NEVER be `NEXT_PUBLIC_` — exposing them in the browser is a critical security issue.

---

## Sources

| Source | Confidence | Note |
|--------|-----------|------|
| npm registry (live, 2026-05-21) | HIGH | All package versions verified |
| `@supabase/ssr` npm metadata | HIGH | Peer dependency on `@supabase/supabase-js ^2.105.3` confirmed |
| Next.js dist-tags | HIGH | `next-14` tag confirmed at `14.2.35` |
| Tailwind dist-tags | HIGH | `next` (v3 LTS) at `3.4.19`; `latest` at `4.3.0` |
| shadcn CLI npm | HIGH | `shadcn@4.8.0` confirmed |
| Vercel cron/timeout patterns | MEDIUM | Standard patterns, docs JS-rendered (not directly scraped) |
| Apify webhook pattern | MEDIUM | Standard Apify API pattern, client library confirmed |
