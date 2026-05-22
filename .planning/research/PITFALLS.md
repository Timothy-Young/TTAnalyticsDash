# Domain Pitfalls: TikTok Shop Affiliate Analytics Dashboard

**Domain:** TikTok scraping + AI batch analysis + Next.js dashboard + nightly pipeline
**Researched:** 2026-05-21
**Confidence:** HIGH for pipeline failure modes (well-documented production patterns); MEDIUM for Apify-specific TikTok actor behavior (changes frequently)

---

## Critical Pitfalls

Mistakes that cause silent data corruption, complete pipeline failures, or rewrites.

---

### Pitfall 1: Vercel Cron Timeout Kills the Nightly Pipeline Silently

**What goes wrong:** Vercel cron jobs on the Hobby plan have a **10-second timeout** for serverless functions. Pro plan raises this to 60 seconds. Even on Pro, complex pipelines (Apify run trigger + poll for completion + Claude API call + Supabase writes) routinely exceed 60 seconds. The cron job times out, the HTTP response is cut off, but the user sees no error — the pipeline simply doesn't run and no data appears in the morning.

**Why it happens:** Apify actors are asynchronous — you trigger a run, then must poll for completion. A TikTok scrape across 2-3 accounts + competitor hashtags can take 3-15 minutes. This is fundamentally incompatible with synchronous Vercel function execution.

**Consequences:** Entire morning briefing is stale or empty. User has no way to know the pipeline failed unless you build explicit monitoring. Silent failure is worse than loud failure.

**Prevention:**
- Design the pipeline as a multi-step state machine from day one, not a single monolithic function
- Use Vercel's `maxDuration` config (up to 800s on Pro plan with fluid compute, or 300s on standard) — but do NOT rely on this as the primary strategy
- Better: Use Apify's webhook callback to trigger the Claude analysis step when the scrape completes, keeping each Vercel function call short
- Or: Use a Supabase Edge Function (no 10s limit) as the pipeline orchestrator, triggered by cron
- Store pipeline run state in the database so the UI can show "last run at X, status: running/complete/failed"

**Detection:** Morning briefing shows yesterday's data. Pipeline run log table in Supabase shows no entry for today. Build a `pipeline_runs` table with `started_at`, `completed_at`, `status`, `error_message` from day one.

**Phase:** Must address in Phase 1 (pipeline architecture). Retrofitting this after other features are built is painful.

---

### Pitfall 2: Apify TikTok Actor Returns Partial or Empty Results Without Errors

**What goes wrong:** The `clockworks/tiktok-scraper` actor completes successfully (exit code 0, status "SUCCEEDED") but returns 0 results, 5 results instead of 50, or results missing key fields like `playCount`, `shareCount`, or `diggCount`. TikTok rate-limits and challenges scrapers aggressively — the actor may silently fall back to returning whatever it could get.

**Why it happens:** TikTok actively detects and throttles scrapers. Actor versions lag behind TikTok's anti-bot changes. TikTok's internal API responses vary by region, login state, and account age of the target being scraped. Field names in the JSON output have changed across actor versions (e.g., `diggCount` vs `likeCount`).

**Consequences:** Claude receives incomplete data, generates analysis based on partial information, and the analysis looks plausible but is wrong. User makes content decisions based on bad data. Worst case: scripts and hooks are generated for products with no real performance signal.

**Prevention:**
- After every Apify run, validate result count against a minimum threshold (e.g., if you requested 50 videos and got fewer than 10, treat as a partial failure)
- Validate required fields exist on each result item before passing to Claude
- Store raw Apify output in Supabase before any transformation — makes debugging possible
- Pin the Apify actor version (use `clockworks/tiktok-scraper#1.2.3` not `clockworks/tiktok-scraper`) so actor updates don't silently break your field mapping
- Build a schema validation layer (Zod) between Apify output and your database writes

**Detection:** Low video counts in the DB for a run date. Fields showing null/undefined in the dashboard. Build a data quality check: compare today's scraped count to a rolling average.

**Phase:** Address schema validation in Phase 1 pipeline. Add data quality monitoring in Phase 2.

---

### Pitfall 3: Claude JSON Output Is Not Guaranteed to Be Valid JSON

**What goes wrong:** The nightly Claude call is designed to return a structured JSON analysis object. Claude produces near-valid JSON: trailing commas, unescaped quotes in text fields (especially in hook copy that contains apostrophes), truncated JSON if the response hits the token limit, or markdown code fences wrapping the JSON (`\`\`\`json ... \`\`\``). `JSON.parse()` throws, the analysis is not stored, and the morning briefing is empty.

**Why it happens:** LLMs are not JSON serializers. They generate token by token — if the response limit is hit mid-object, the JSON is incomplete. Natural language in analysis fields (hooks, scripts) contains characters that break JSON strings. Claude sometimes wraps JSON in markdown even when instructed not to.

**Consequences:** Total loss of the nightly analysis. User opens the app in the morning to an empty briefing with no explanation.

**Prevention:**
- Use Claude's `tool_use` / function calling (structured output) instead of asking for raw JSON in the prompt — this guarantees valid JSON schema conformance
- Alternatively, set response format in the system prompt AND add a post-processing step that strips markdown fences, fixes trailing commas, and retries once on parse failure
- Break the single large Claude call into smaller calls if you approach token limits — e.g., one call per product rather than all products at once
- Set a conservative `max_tokens` that leaves buffer — if your prompt is 2000 tokens and you want 4000 output tokens, ensure the model context window supports 6000+ total
- Store the raw Claude response string in the DB before parsing — so you can debug failures and potentially retry parsing later

**Detection:** `pipeline_runs` table shows status "failed" with error "JSON parse error". Log the raw Claude response to a `pipeline_run_logs` table.

**Phase:** Address in Phase 1 (pipeline design). Using `tool_use` for structured output is a one-time architectural decision — make it before writing any Claude integration code.

---

### Pitfall 4: Supabase RLS Blocks the Nightly Pipeline

**What goes wrong:** Row-Level Security is enabled on Supabase tables (as it should be for user data). The nightly pipeline runs as a Vercel cron job — it is NOT a user session, has no JWT token, and hits Supabase as an unauthenticated caller. Every write to the database fails with a 403 or silently returns 0 rows affected.

**Why it happens:** Developers build and test the pipeline using the `service_role` key locally (which bypasses RLS), then deploy to Vercel with the `anon` key for "security" — and every pipeline write silently fails in production. Or RLS policies are written for user-facing reads but not for service-role writes.

**Consequences:** Pipeline appears to succeed (no thrown errors if using upsert patterns that return empty arrays on RLS failure), but no data is written. Every morning is empty.

**Prevention:**
- Use the Supabase `service_role` key in the Vercel cron route — this is correct and appropriate because the cron route is server-side and never exposed to the client
- Never use the `service_role` key in client-side code or in routes that handle user input without validation
- Explicitly test RLS policies with both the `anon` key and the `service_role` key during development
- Add a post-write row count check: after writing the pipeline results, query the count and assert it matches what was written

**Detection:** Pipeline logs show "success" but tables are empty. Test explicitly by checking `supabase.from('table').select('count')` immediately after a write in the pipeline.

**Phase:** Address in Phase 1. RLS architecture must be decided before any table is created.

---

### Pitfall 5: The "One Claude Call" Budget Breaks Under Real Data Volume

**What goes wrong:** The architecture specifies one Claude API call per night. In testing with mock data this works fine. In production with real data — 2-3 accounts, 50 videos each, 5+ competitor accounts, multiple products — the prompt becomes 6,000-10,000 tokens. This hits token limits, causes truncated responses, or costs significantly more than expected per month.

**Why it happens:** TikTok video metadata is verbose. Video descriptions alone can be 200+ characters each. Competitor data multiplies the input size. The single-call architecture that looks clean in planning becomes impractical at real data scale.

**Consequences:** Either the prompt is truncated to fit (losing important context), the response is truncated (incomplete analysis), or the nightly cost spikes unexpectedly. At scale, one call per night at claude-sonnet-4 pricing may cost $5-15/night which was not anticipated.

**Prevention:**
- Implement aggressive data summarization before the Claude call: pass only the top 10 videos per account (not all 50), pass engagement ratios not raw counts, truncate descriptions to 100 chars
- Design the prompt to be data-efficient: structured tables not prose descriptions
- Set a hard token budget for input and measure it in development — count tokens before sending the call
- Consider a two-tier approach: Claude Haiku for per-video classification (cheap), Claude Sonnet only for the final synthesis (expensive but minimal tokens)
- Add a pre-flight token estimate that logs the expected cost of each run to the `pipeline_runs` table

**Detection:** Pipeline runs that take longer than usual. Claude responses that end mid-sentence. Monitor `input_tokens` and `output_tokens` from the API response and store them.

**Phase:** Address in Phase 1 (prompt design). Token efficiency is a first-class constraint, not an afterthought.

---

## Moderate Pitfalls

Issues that cause degraded experience or require significant debugging but not a full rewrite.

---

### Pitfall 6: Next.js App Router Server Component Data Fetching Stale Cache

**What goes wrong:** Next.js 14 App Router aggressively caches `fetch()` calls in server components. The morning briefing page fetches from a Supabase API route that was cached at build time or from a previous ISR cycle. The user sees yesterday's data even after the pipeline has successfully written today's analysis.

**Why it happens:** Developers unfamiliar with App Router's new caching model (which differs substantially from Pages Router) use `fetch()` without cache configuration. The default behavior caches indefinitely.

**Prevention:**
- Use `cache: 'no-store'` on all data fetches from the pipeline results tables — this data changes nightly but should always be fresh when viewed
- Use Supabase client-side JS (`createClientComponentClient`) for dashboard components that need to feel responsive, to bypass Next.js's fetch cache entirely
- Set appropriate `revalidate` only on truly static content (the app's settings page, product list)

**Detection:** Browser hard refresh shows different data than a normal refresh. Pipeline run timestamp in the DB is today but UI shows yesterday's analysis timestamp.

**Phase:** Address in Phase 2 (dashboard build). A single architectural note in the data fetching layer prevents this entirely.

---

### Pitfall 7: Apify Actor Input Schema Changes Break Existing Runs

**What goes wrong:** Apify updates the `clockworks/tiktok-scraper` actor and changes input parameter names, default values, or removes options. Your existing Apify API calls that worked last month now produce errors or unexpected behavior.

**Prevention:**
- Pin to a specific actor version in your Apify API calls (not `latest`)
- Document the exact input schema you're using and the actor version in code comments
- Set up a simple weekly smoke test: trigger a small 5-item scrape manually and verify the output shape

**Detection:** Sudden drop in scraped video counts. Actor run status shows "FAILED" with input validation errors.

**Phase:** Address in Phase 1. Pin versions before writing any pipeline code.

---

### Pitfall 8: Supabase Free Tier Connection Limits Under Polling

**What goes wrong:** The nightly pipeline polls Apify for run completion in a loop (e.g., check every 30 seconds until done). Each poll is a new Vercel serverless function invocation, which may open a new Supabase connection. Supabase's free tier limits direct connections (typically 60 concurrent). Under load or if polling loops are not correctly implemented, connection exhaustion causes database errors.

**Prevention:**
- Use Supabase's connection pooler (Supavisor) URL, not the direct connection string — especially in serverless environments
- Do not open Supabase connections in polling loops unless necessary — the pipeline status check doesn't need DB access, only the final write does
- Use `pgBouncer` mode connection strings for all Vercel function database access

**Detection:** Supabase logs show "too many connections" errors. Pipeline intermittently fails with database connection errors.

**Phase:** Address in Phase 1 (infrastructure setup). Use the pooler URL from day one.

---

### Pitfall 9: TikTok Scraper Returns No Data for Private or Changed Accounts

**What goes wrong:** Competitor accounts being tracked change their privacy settings, change their username, or get banned. The Apify actor returns 0 results for those accounts without an error. The pipeline writes "no data" for those competitors, and Claude's analysis notes the absence — but the user doesn't know why the competitor data disappeared.

**Prevention:**
- Validate per-account result counts after each scrape run
- Store account-level scrape metadata (account handle, result count, last successful scrape date)
- Surface "competitor account returned 0 results" as a warning in the morning briefing, not a silent gap

**Detection:** Competitor section of morning briefing is empty for specific accounts while others populate normally.

**Phase:** Address in Phase 3 (competitor research feature).

---

## Minor Pitfalls

---

### Pitfall 10: Vercel Environment Variables Not Available to Cron Routes

**What goes wrong:** Cron route at `/api/cron/nightly` can't access `APIFY_API_KEY` or `CLAUDE_API_KEY` because environment variables were added to Vercel after the initial deployment and weren't propagated to the preview/production environment, or the route is in a different scope.

**Prevention:**
- After adding any environment variable in Vercel dashboard, trigger a new deployment — env vars are baked in at build time for some contexts
- Add a `GET /api/health` route that checks for the presence of all required env vars and returns their names (not values) — run this after every deployment

**Phase:** Address in Phase 1.

---

### Pitfall 11: shadcn/ui Component Hydration Mismatches

**What goes wrong:** shadcn/ui components that use browser-only APIs (e.g., Recharts for charts, Radix UI popovers) cause hydration errors when rendered in server components. The chart renders on the server with no data, then the client hydrates with data, causing a React hydration mismatch.

**Prevention:**
- Mark any component using Recharts or interactive shadcn/ui primitives with `"use client"` directive
- Use Next.js `dynamic()` with `{ ssr: false }` for chart components as a backstop

**Detection:** Console errors about hydration mismatches. Charts that flash or render incorrectly on first load.

**Phase:** Address in Phase 2 (dashboard build).

---

### Pitfall 12: Claude Analysis Confidently Hallucinating Trends

**What goes wrong:** Claude generates a morning briefing that sounds authoritative ("Hook pattern A performed 340% better than Hook pattern B") but the underlying data has only 3 videos with Hook pattern A and 1 with Hook pattern B. The analysis is statistically meaningless but presented as confident.

**Prevention:**
- Include minimum sample size thresholds in the Claude prompt: "Only report patterns when at least N=5 examples exist"
- Ask Claude to include confidence qualifiers: "Based on X videos..." not just bare claims
- Show raw counts alongside AI-generated insights in the UI

**Detection:** User notices the briefing contradicts their real experience. Hard to detect programmatically — this is a prompt engineering problem.

**Phase:** Address in Phase 1 (prompt design).

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Phase 1: Pipeline infrastructure | Vercel timeout kills the run silently | Multi-step state machine; Apify webhook or Edge Function orchestrator |
| Phase 1: Claude integration | JSON parse failure kills nightly analysis | Use `tool_use` structured output from day one |
| Phase 1: Supabase setup | RLS blocks pipeline writes | `service_role` key for cron route; test RLS explicitly |
| Phase 1: Apify integration | Actor version drift breaks field mapping | Pin actor version; Zod schema validation on output |
| Phase 2: Dashboard build | Stale Next.js cache shows yesterday's data | `cache: 'no-store'` on all pipeline result fetches |
| Phase 2: Charts | Hydration errors with Recharts | `"use client"` on all chart components |
| Phase 3: Competitor research | Missing competitor data (private/banned accounts) | Per-account scrape health tracking |
| All phases: Token budget | Prompt size exceeds budget at real data scale | Measure token count in dev; summarize before sending |

---

## Sources

- Confidence: HIGH — Vercel function timeout limits, Supabase connection pooler requirements, Next.js App Router cache behavior, and Claude JSON output instability are well-documented production failure modes encountered widely in this stack combination (training data through August 2025)
- Confidence: MEDIUM — Apify TikTok actor-specific behavior (field name changes, partial result returns) is based on community-reported patterns; actor behavior changes frequently and should be verified against current Apify documentation and the specific actor version in use
- Confidence: HIGH — Claude structured output via `tool_use` as a JSON reliability solution is documented in Anthropic's official API docs
- Supabase connection pooling: https://supabase.com/docs/guides/database/connecting-to-postgres#connection-pooler
- Vercel function limits: https://vercel.com/docs/functions/runtimes#max-duration
- Claude tool use for structured output: https://docs.anthropic.com/claude/docs/tool-use
