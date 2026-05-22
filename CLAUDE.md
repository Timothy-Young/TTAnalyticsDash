<!-- GSD:project-start source:PROJECT.md -->
## Project

**TikTok Co-Pilot**

A private, single-user web application for an experienced TikTok Shop affiliate creator in the beauty/skincare niche. She opens it each morning to see what worked, what to film today, and exactly how to film it. All intelligence is pre-analyzed nightly via a single Claude API call — the dashboard is read-only during the day.

**Core Value:** Every morning she gets a clear, actionable briefing that tells her exactly what to film and how — based on real competitor data and her own performance trends. No guesswork, no spreadsheets.

### Constraints

- **Tech Stack**: Next.js 14 (App Router), Tailwind CSS, shadcn/ui, Supabase, Apify, Claude API, Vercel
- **AI Budget**: One Claude API call per night (claude-sonnet-4-20250514, max 4000 tokens)
- **Data Source**: Apify actors (`clockworks/tiktok-scraper`, `apify/tiktok-hashtag-scraper`)
- **Hosting**: Vercel with cron job support
- **Auth**: Supabase Auth, single user email/password
- **No Mock Data**: Empty states with helpful instructions instead
<!-- GSD:project-end -->

<!-- GSD:stack-start source:research/STACK.md -->
## Technology Stack

## Stack Decision Context
- Exact current versions (verified from npm registry 2026-05-21)
- Integration patterns between the chosen technologies
- Configuration gotchas specific to this stack combination
- Supporting library recommendations within the constraints
## Core Framework Layer
### Next.js
| Item | Value |
|------|-------|
| Package | `next` |
| **Pinned version** | `14.2.35` (latest v14 stable — tag `next-14`) |
| **Current latest** | `16.2.6` — do NOT upgrade, project spec locks to v14 |
| App Router | Yes — use exclusively, no Pages Router |
| Runtime | Node.js (not Edge) — required for Apify client and Claude SDK |
## UI Layer
### Tailwind CSS
| Item | Value |
|------|-------|
| Package | `tailwindcss` |
| **Pinned version** | `3.4.19` (v3 LTS — tag `next`) |
| **Do NOT use** | `4.3.0` (v4 latest) |
### shadcn/ui
| Item | Value |
|------|-------|
| CLI package | `shadcn` |
| **CLI version** | `4.8.0` |
| Component registry | `https://ui.shadcn.com/r` |
| Style | `new-york` (more refined, better for dark theme) |
| Base color | `zinc` (pairs well with the custom coral accent `#FF4D6D`) |
- `card`, `table`, `badge` — data display
- `dialog`, `sheet` — forms and modals
- `chart` (recharts wrapper) — built into shadcn v4+
- `button`, `input`, `form` — CRUD interactions
- `separator`, `skeleton` — polish and loading states
### Supporting UI Libraries
| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| `lucide-react` | `1.16.0` | Icons | shadcn/ui default icon set, consistent style |
| `class-variance-authority` | `0.7.1` | Component variants | Required by shadcn/ui components |
| `tailwind-merge` | `3.6.0` | Class merging | Required by shadcn/ui `cn()` utility |
| `clsx` | latest | Conditional classes | Paired with tailwind-merge in `cn()` |
| `recharts` | `3.8.1` | Charts | Project spec; supports React 18/19 |
## Data Layer
### Supabase
| Item | Value |
|------|-------|
| Client package | `@supabase/supabase-js` `2.106.1` |
| SSR package | `@supabase/ssr` `0.10.3` |
| Peer requirement | `@supabase/ssr` requires `@supabase/supabase-js ^2.105.3` |
## AI Integration Layer
### Anthropic Claude API
| Item | Value |
|------|-------|
| Package | `@anthropic-ai/sdk` |
| **Version** | `0.98.0` |
| Model | `claude-sonnet-4-20250514` (as specified) |
| Max tokens | `4000` (project budget constraint) |
| Usage context | Server-only, nightly pipeline route handler |
- Do not stream responses for the nightly job (no user waiting, streaming adds complexity)
- Do not call Claude from client components (exposes API key, violates architecture)
- Do not use tool use / function calling — overkill for structured text output
- Do not exceed 4000 max_tokens — cost control per spec
## Data Pipeline Layer
### Apify
| Item | Value |
|------|-------|
| Package | `apify-client` |
| **Version** | `2.23.3` |
| Actors | `clockworks/tiktok-scraper`, `apify/tiktok-hashtag-scraper` |
| Usage context | Server-only, nightly pipeline route handler |
## Hosting Layer
### Vercel
| Item | Value |
|------|-------|
| Plan | Pro recommended (300s function timeout needed for pipeline) |
| Cron | Defined in `vercel.json`, free on Pro |
| Node.js runtime | 20.x (current Vercel default for Next.js 14) |
## Validation and Type Safety
| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| `typescript` | `5.x` (bundled with Next.js) | Type safety | Required |
| `zod` | `4.4.3` | Runtime validation | Validate Apify payloads, Claude JSON responses, API inputs |
## Development Tooling
| Tool | Version/Config | Purpose |
|------|---------------|---------|
| TypeScript | `5.x` (Next.js bundled) | Type safety |
| ESLint | `next/core-web-vitals` config | Linting |
| Prettier | Latest | Formatting |
| `date-fns` | `4.2.1` | Date formatting for analytics UI |
## Alternatives Considered and Rejected
| Category | Recommended | Rejected | Why Rejected |
|----------|-------------|----------|--------------|
| CSS framework | Tailwind CSS v3 | Tailwind v4 | shadcn/ui not compatible with v4 yet |
| Charts | recharts `3.8.1` | Chart.js, Victory | Project spec; recharts has shadcn/ui integration built in |
| State management | React server components + minimal `useState` | Redux, Zustand | Unnecessary — app is mostly read-only display of pre-analyzed data |
| Data fetching | Next.js `fetch` in server components | TanStack Query | TanStack Query adds complexity; server components handle data fetching; the app is read-only |
| Pipeline orchestration | Vercel cron + Apify webhooks | Bull/BullMQ, Inngest | No need for queue infrastructure on a single nightly job |
| DB access | Supabase client | Prisma, Drizzle | Supabase client is sufficient; adding an ORM layer on top of Supabase is unnecessary |
## Exact Package Installation
# Initialize Next.js 14
# Note: create-next-app will install Tailwind v3; verify it didn't pull v4
# Supabase
# Apify
# Claude
# UI dependencies
# Validation + utilities
# shadcn/ui (run after above)
## Environment Variables Checklist
# .env.local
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
<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->
## Conventions

Conventions not yet established. Will populate as patterns emerge during development.
<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->
## Architecture

Architecture not yet mapped. Follow existing patterns found in the codebase.
<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->
## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->
## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `/gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `/gsd-debug` for investigation and bug fixing
- `/gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.
<!-- GSD:workflow-end -->



<!-- GSD:profile-start -->
## Developer Profile

> Profile not yet configured. Run `/gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
