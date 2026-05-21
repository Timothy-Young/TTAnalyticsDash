# TikTok Co-Pilot

## What This Is

A private, single-user web application for an experienced TikTok Shop affiliate creator in the beauty/skincare niche. She opens it each morning to see what worked, what to film today, and exactly how to film it. All intelligence is pre-analyzed nightly via a single Claude API call — the dashboard is read-only during the day.

## Core Value

Every morning she gets a clear, actionable briefing that tells her exactly what to film and how — based on real competitor data and her own performance trends. No guesswork, no spreadsheets.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Nightly automated data pipeline (Apify scrape + Claude analysis)
- [ ] Morning briefing page with wins, opportunities, warnings, and filming schedule
- [ ] Channel performance dashboard with KPIs, charts, and top videos
- [ ] Product management with full CRUD
- [ ] Per-product AI-generated video scripts (hook, body, CTA, hashtags)
- [ ] Competitor video research and pattern analysis per product
- [ ] Multi-account support (2-3 TikTok accounts)
- [ ] Supabase Auth (single user, email/password)
- [ ] Manual pipeline trigger from Settings
- [ ] Refined editorial dark theme with coral/pink accent

### Out of Scope

- Live AI calls from the frontend — all Claude usage is nightly batch
- Email notifications — in-app briefing only
- Multi-user/team support — single user app
- Mobile-native app — web-first, mobile-readable
- Real-time TikTok data — nightly scrape cadence is sufficient
- Video hosting or playback — links to TikTok only

## Context

- Creator is experienced (6+ months), posts daily, knows what works — UI should feel like a tool for a pro, not a tutorial
- Primary niche: beauty/skincare products on TikTok Shop
- Manages 2-3 TikTok accounts across related niches
- Existing accounts: Apify, Supabase, Vercel all ready
- Spec defines a detailed 6-phase build order, database schema, API routes, and nightly pipeline architecture
- Design direction: premium editorial dark theme (#0A0A0F background, #FF4D6D coral accent, warm off-white text)
- Desktop-first but tablet/mobile readable

## Constraints

- **Tech Stack**: Next.js 14 (App Router), Tailwind CSS, shadcn/ui, Supabase, Apify, Claude API, Vercel
- **AI Budget**: One Claude API call per night (claude-sonnet-4-20250514, max 4000 tokens)
- **Data Source**: Apify actors (`clockworks/tiktok-scraper`, `apify/tiktok-hashtag-scraper`)
- **Hosting**: Vercel with cron job support
- **Auth**: Supabase Auth, single user email/password
- **No Mock Data**: Empty states with helpful instructions instead

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Single nightly Claude call vs per-request | Cost control, batch is more efficient, user doesn't need real-time AI | — Pending |
| Supabase over custom backend | Auth, DB, and hosting in one platform; user already has account | — Pending |
| Apify over direct scraping | Reliable TikTok data extraction without maintaining scrapers | — Pending |
| Editorial dark theme | Premium feel for a content studio tool, not generic SaaS | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-05-21 after initialization*
