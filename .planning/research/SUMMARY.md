# Research Summary: TikTok Co-Pilot

**Synthesized:** 2026-05-21
**Sources:** STACK.md, FEATURES.md, ARCHITECTURE.md, PITFALLS.md

---

## Top 5 Decisions (Must Resolve Before Building)

| # | Decision | Recommendation | Impact |
|---|----------|---------------|--------|
| 1 | Vercel plan tier | Need Pro plan (300s timeout) or redesign pipeline as multi-step state machine | Pipeline architecture |
| 2 | Claude response format | Use `tool_use` structured output + Zod validation, not raw JSON prompt | Data integrity |
| 3 | Tailwind version | Pin to `tailwindcss@3.4.19` — v4 breaks shadcn/ui | Frontend setup |
| 4 | Pipeline orchestration | Fire-and-poll pattern (start Apify, poll completion, then Claude) | Reliability |
| 5 | Supabase client strategy | 3 distinct clients: server (RSC), browser (client components), service_role (pipeline) | Auth correctness |

---

## Stack Summary

- **Next.js 14.2.35** (pinned, not latest 16.x) — App Router, Node.js runtime only
- **Tailwind 3.4.19** (must pin — v4 breaks shadcn/ui compatibility)
- **Supabase SSR** via `@supabase/ssr` — cookie-based auth, middleware pattern
- **Apify Client** — fire-and-poll async pattern for scraping
- **Anthropic SDK** — `claude-sonnet-4-20250514`, use tool_use for structured JSON
- **Recharts** for all charting
- **Zod** for runtime validation of external API responses

---

## Architecture Summary

- **RSC-first**: All dashboard pages are read-only — server components query Supabase directly
- **Client islands only for**: charts (recharts), pipeline trigger button, login form
- **Pipeline as discrete module**: `lib/pipeline.ts` with named steps (scrapeOwn → scrapeCompetitors → analyze → writeBriefing → writeScripts)
- **Upsert by tiktok_video_id**: Pipeline idempotency — safe to re-run
- **Build order**: Schema + Auth → Pipeline → Dashboard views (build data flow before UI)

---

## Feature Gaps Worth Considering

| Gap | Effort | Value | Recommendation |
|-----|--------|-------|----------------|
| GMV/revenue tracking | Medium | High | Add manual commission entry field; defer automation |
| Hook type classification | Low | High | Claude can tag during nightly analysis — nearly free |
| Cross-account comparison | Low | Medium | Natural extension of multi-account; add in dashboard phase |
| Product lifecycle signals | Medium | Medium | Competitor trend velocity from existing data; defer to later phase |

---

## Top 5 Risks & Mitigations

| Risk | Severity | Mitigation |
|------|----------|------------|
| Vercel timeout kills pipeline | Critical | Multi-step pipeline with `maxDuration`, poll pattern, `pipeline_runs` monitoring |
| Claude returns invalid JSON | Critical | Use `tool_use` structured output + Zod schema validation |
| Apify returns partial/empty data | High | Validate result count + required fields before processing; pin actor version |
| Supabase RLS blocks pipeline writes | High | Use `service_role` key for all pipeline operations; test both contexts |
| Tailwind v4 auto-upgrade breaks UI | Medium | Pin exact version `3.4.19` in package.json; no ranges |

---

## Recommended Build Order

1. **Foundation** — Schema, auth, Supabase clients, env vars, layout shell
2. **Pipeline Core** — Apify integration, fire-and-poll, DB writes, pipeline_runs logging
3. **Claude Analysis** — Prompt assembly, tool_use response, briefing/script writes
4. **Dashboard Views** — Briefing page, channel stats, charts (data is flowing by now)
5. **Product & Script UI** — CRUD, script display, competitor grids
6. **Research & Polish** — Trending page, skeleton loaders, mobile, empty states

---

## Open Questions for User

1. What Vercel plan tier? (Hobby = 10s limit, Pro = 300s, changes pipeline complexity significantly)
2. Does she track revenue/commissions anywhere currently? (Informs GMV feature priority)
3. Exact Apify actor IDs to verify — `clockworks/tiktok-scraper` still active in her Apify account?

---
*Synthesized from 4 parallel research agents on 2026-05-21*
