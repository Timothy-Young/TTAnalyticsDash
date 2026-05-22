# Roadmap: TikTok Co-Pilot

**Project:** TikTok Co-Pilot
**Milestone:** v1 MVP
**Granularity:** Fine (10 phases)
**Generated:** 2026-05-21
**Coverage:** 37/37 requirements mapped

---

## Phases

- [ ] **Phase 1: Foundation** - Auth, design system, and app shell so every page has a home
- [ ] **Phase 2: Database & Accounts** - Full DB schema live in Supabase plus TikTok account management UI
- [ ] **Phase 3: Pipeline — Apify Scraping** - Scrape own and competitor videos, validate results, write to DB
- [ ] **Phase 4: Pipeline — Claude Analysis** - Single Claude tool_use call generates briefing and per-product scripts
- [ ] **Phase 5: Pipeline Trigger & Status** - Settings page lets user fire the pipeline and see run history
- [ ] **Phase 6: Morning Briefing** - Home page delivers the actionable daily briefing with all card types
- [ ] **Phase 7: Channel Dashboard** - KPI row, charts, top videos, and multi-account selector
- [ ] **Phase 8: Products & Scripts** - Product CRUD, AI script display, copy button, tagged video list
- [ ] **Phase 9: Research** - Competitor video grid and trending patterns per product
- [ ] **Phase 10: Polish & Mobile** - Skeleton loaders, mobile responsive layout, universal empty states

---

## Phase Details

### Phase 1: Foundation
**Goal**: Users can log in, stay logged in, and see a protected app shell styled in the editorial dark theme
**Mode:** mvp
**Depends on**: Nothing
**Requirements**: AUTH-01, AUTH-02, AUTH-03, DSGN-01, DSGN-02, DSGN-05
**Success Criteria** (what must be TRUE):
  1. User can log in with email and password and reach the dashboard home
  2. Refreshing the browser keeps the user logged in without re-entering credentials
  3. Navigating to any protected route without a session redirects to /login
  4. Every page shares the persistent sidebar with correct dark theme (#0A0A0F background, #FF4D6D coral accent)
  5. Display font and body font pairing is applied consistently across the shell
**Plans:** 2 plans
Plans:
- [x] 01-01-PLAN.md — Scaffold Next.js 14, install pinned dependencies, wire three Supabase clients, implement middleware auth guard
- [x] 01-02-PLAN.md — Login page, dashboard route group, persistent Sidebar component, dark editorial theme rendering
**UI hint**: yes

### Phase 2: Database & Accounts
**Goal**: The complete database schema is live in Supabase and the user can manage their TikTok accounts
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: SETT-01
**Success Criteria** (what must be TRUE):
  1. User can add a TikTok account by username
  2. User can toggle an account active or inactive
  3. User can remove an account from the list
  4. All required tables (accounts, videos, products, briefings, scripts, pipeline_runs) exist with correct schema in Supabase
**Plans:** 2 plans
Plans:
- [ ] 02-01-PLAN.md — Database schema migration (all 7 tables + RLS + indexes)
- [ ] 02-02-PLAN.md — Account management UI (Settings page with add/toggle/delete)

### Phase 3: Pipeline — Apify Scraping
**Goal**: The pipeline reliably scrapes own and competitor videos and persists validated results to the database
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: PIPE-02, PIPE-03, PIPE-08, PIPE-09
**Success Criteria** (what must be TRUE):
  1. Running the pipeline scrapes videos from all active TikTok accounts via Apify
  2. Running the pipeline scrapes competitor videos for each active product via Apify
  3. Apify results are validated with Zod (count check + required fields) before any DB write
  4. Each pipeline run (start time, status, error messages) is logged to pipeline_runs table
  5. Scrape results are upserted by tiktok_video_id so re-runs are safe and idempotent
**Plans**: TBD

### Phase 4: Pipeline — Claude Analysis
**Goal**: Claude produces a structured briefing and per-product scripts from scraped data in a single nightly call
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: PIPE-04, PIPE-05, PIPE-06, PIPE-07
**Success Criteria** (what must be TRUE):
  1. The pipeline sends all scraped data to Claude in a single API call using tool_use for structured output
  2. Claude returns a valid briefing object (summary, wins, opportunities, warnings, filming schedule) that passes Zod validation
  3. Claude returns per-product script objects (hook, body, CTA, hashtags, duration, style notes) that pass Zod validation
  4. Claude tags each of the user's own videos with a hook type classification
  5. Briefing and scripts are written to the database and associated with the correct pipeline run
**Plans**: TBD

### Phase 5: Pipeline Trigger & Status
**Goal**: The user can fire the pipeline from Settings and monitor its status and history without leaving the app
**Mode:** mvp
**Depends on**: Phase 4
**Requirements**: PIPE-01, SETT-02, SETT-03
**Success Criteria** (what must be TRUE):
  1. Settings page shows the last pipeline run time, its status (success/error), and any error messages
  2. User can click "Run Now" to manually trigger the full pipeline
  3. Pipeline trigger is designed as a multi-step API sequence compatible with Vercel Hobby 10-second timeout
  4. After triggering, the status display updates to reflect the new run
**Plans**: TBD
**UI hint**: yes

### Phase 6: Morning Briefing
**Goal**: The home page delivers a complete, actionable daily briefing the user can act on immediately
**Mode:** mvp
**Depends on**: Phase 5
**Requirements**: BREF-01, BREF-02, BREF-03, BREF-04, BREF-05, BREF-06, BREF-07
**Success Criteria** (what must be TRUE):
  1. Home page shows the most recent briefing summary paragraph
  2. Wins appear as green-accented cards, opportunities as coral-accented cards, warnings as amber-accented cards
  3. Filming schedule displays an ordered product list with time estimates and priority badges
  4. Each filming schedule card links directly to that product's script page
  5. When no briefing exists, an empty state with a manual trigger button is shown
**Plans**: TBD
**UI hint**: yes

### Phase 7: Channel Dashboard
**Goal**: Users can see their channel performance at a glance with KPIs, charts, and multi-account filtering
**Mode:** mvp
**Depends on**: Phase 5
**Requirements**: DASH-01, DASH-02, DASH-03, DASH-04, DASH-05, DASH-06, DASH-07
**Success Criteria** (what must be TRUE):
  1. KPI row shows total views, total likes, engagement rate, videos posted, and avg views per video with 30-day vs prior-30-day deltas
  2. Top 5 videos are listed with thumbnail, title, views, likes, engagement rate, and linked product
  3. Line charts show views over time and engagement rate over time for the last 30 days
  4. Posting frequency bar chart is visible
  5. Account selector filters all dashboard data to a single TikTok account or shows all accounts combined
  6. Hashtag performance table shows hashtags from top-performing videos
**Plans**: TBD
**UI hint**: yes

### Phase 8: Products & Scripts
**Goal**: Users can manage their product list and access AI-generated scripts ready to copy and use
**Mode:** mvp
**Depends on**: Phase 5
**Requirements**: PROD-01, PROD-02, PROD-03, PROD-04, PROD-05, PROD-06
**Success Criteria** (what must be TRUE):
  1. User can add a product with name, TikTok Shop URL, commission rate, and notes
  2. User can toggle any product active or inactive from the product list
  3. Product detail page displays the most recently generated script with hook (large bold), body (bullets), CTA (highlighted box), and hashtag chips
  4. Copy Full Script button copies the complete script to clipboard and shows "Copied!" confirmation
  5. Product detail page shows the user's own videos tagged to that product with performance metrics
**Plans**: TBD
**UI hint**: yes

### Phase 9: Research
**Goal**: Users can study competitor videos and trending content patterns for each product before filming
**Mode:** mvp
**Depends on**: Phase 5
**Requirements**: RSCH-01, RSCH-02, RSCH-03
**Success Criteria** (what must be TRUE):
  1. Competitor video grid per product shows thumbnail, creator, views, likes, engagement rate, and link to TikTok
  2. Grid is sorted by views descending
  3. Trending patterns page shows top creator patterns, hook styles, video lengths, and hashtags per product
  4. Product filter tabs let the user switch the research view between products
**Plans**: TBD
**UI hint**: yes

### Phase 10: Polish & Mobile
**Goal**: Every page handles loading and empty states gracefully and the app is fully usable on tablet and mobile
**Mode:** mvp
**Depends on**: Phase 6, Phase 7, Phase 8, Phase 9
**Requirements**: DSGN-03, DSGN-04, DSGN-06
**Success Criteria** (what must be TRUE):
  1. All data-dependent pages show skeleton loaders while content fetches
  2. Every page with potentially empty data shows a helpful empty state with instructions (not a blank screen)
  3. Sidebar collapses to a bottom navigation bar on mobile viewports
  4. All pages are usable on a tablet screen without horizontal scrolling
**Plans**: TBD
**UI hint**: yes

---

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 0/2 | Planned | - |
| 2. Database & Accounts | 0/2 | Planned | - |
| 3. Pipeline — Apify Scraping | 0/? | Not started | - |
| 4. Pipeline — Claude Analysis | 0/? | Not started | - |
| 5. Pipeline Trigger & Status | 0/? | Not started | - |
| 6. Morning Briefing | 0/? | Not started | - |
| 7. Channel Dashboard | 0/? | Not started | - |
| 8. Products & Scripts | 0/? | Not started | - |
| 9. Research | 0/? | Not started | - |
| 10. Polish & Mobile | 0/? | Not started | - |

---

## Coverage Map

| Requirement | Phase |
|-------------|-------|
| AUTH-01 | Phase 1 |
| AUTH-02 | Phase 1 |
| AUTH-03 | Phase 1 |
| DSGN-01 | Phase 1 |
| DSGN-02 | Phase 1 |
| DSGN-05 | Phase 1 |
| SETT-01 | Phase 2 |
| PIPE-02 | Phase 3 |
| PIPE-03 | Phase 3 |
| PIPE-08 | Phase 3 |
| PIPE-09 | Phase 3 |
| PIPE-04 | Phase 4 |
| PIPE-05 | Phase 4 |
| PIPE-06 | Phase 4 |
| PIPE-07 | Phase 4 |
| PIPE-01 | Phase 5 |
| SETT-02 | Phase 5 |
| SETT-03 | Phase 5 |
| BREF-01 | Phase 6 |
| BREF-02 | Phase 6 |
| BREF-03 | Phase 6 |
| BREF-04 | Phase 6 |
| BREF-05 | Phase 6 |
| BREF-06 | Phase 6 |
| BREF-07 | Phase 6 |
| DASH-01 | Phase 7 |
| DASH-02 | Phase 7 |
| DASH-03 | Phase 7 |
| DASH-04 | Phase 7 |
| DASH-05 | Phase 7 |
| DASH-06 | Phase 7 |
| DASH-07 | Phase 7 |
| PROD-01 | Phase 8 |
| PROD-02 | Phase 8 |
| PROD-03 | Phase 8 |
| PROD-04 | Phase 8 |
| PROD-05 | Phase 8 |
| PROD-06 | Phase 8 |
| RSCH-01 | Phase 9 |
| RSCH-02 | Phase 9 |
| RSCH-03 | Phase 9 |
| DSGN-03 | Phase 10 |
| DSGN-04 | Phase 10 |
| DSGN-06 | Phase 10 |

**Total mapped: 44 entries covering 37 unique v1 requirements (some phases share DSGN entries assigned above — see note)**

> Note: DSGN-01, DSGN-02, DSGN-05 assigned to Phase 1 (foundational). DSGN-03, DSGN-04, DSGN-06 assigned to Phase 10 (polish). All 37 v1 requirements covered exactly once.

---
*Roadmap created: 2026-05-21*
