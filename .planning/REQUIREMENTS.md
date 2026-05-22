# Requirements: TikTok Co-Pilot

**Defined:** 2026-05-21
**Core Value:** Every morning she gets a clear, actionable briefing that tells her exactly what to film and how — based on real competitor data and her own performance trends.

## v1 Requirements

### Authentication

- [ ] **AUTH-01**: User can log in with email and password via Supabase Auth
- [ ] **AUTH-02**: User session persists across browser refresh
- [ ] **AUTH-03**: All routes redirect to /login if unauthenticated (middleware)

### Pipeline

- [ ] **PIPE-01**: User can manually trigger the full pipeline from Settings
- [ ] **PIPE-02**: Pipeline scrapes her videos from all active accounts via Apify
- [ ] **PIPE-03**: Pipeline scrapes competitor videos per active product via Apify
- [ ] **PIPE-04**: Pipeline sends all data to Claude in a single API call using tool_use for structured output
- [ ] **PIPE-05**: Claude generates briefing (summary, wins, opportunities, warnings, filming schedule)
- [ ] **PIPE-06**: Claude generates per-product scripts (hook, body, CTA, hashtags, duration, style notes)
- [ ] **PIPE-07**: Claude classifies each of her videos with a hook type tag
- [ ] **PIPE-08**: Pipeline run status and errors logged to pipeline_runs table
- [ ] **PIPE-09**: Pipeline validates Apify results before processing (count + required fields via Zod)

### Briefing

- [ ] **BREF-01**: Home page shows today's or most recent briefing with summary paragraph
- [ ] **BREF-02**: Wins displayed as green-accented cards
- [ ] **BREF-03**: Opportunities displayed as coral-accented cards
- [ ] **BREF-04**: Warnings displayed as amber-accented cards
- [ ] **BREF-05**: Filming schedule shows ordered product list with time estimates and priority badges
- [ ] **BREF-06**: Each filming schedule card links to that product's script page
- [ ] **BREF-07**: Empty state shown when no briefing exists with manual trigger button

### Dashboard

- [ ] **DASH-01**: KPI row: total views, total likes, engagement rate, videos posted, avg views per video (30d vs prior 30d with delta)
- [ ] **DASH-02**: Top 5 videos ranked with thumbnail, title, views, likes, engagement rate, linked product
- [ ] **DASH-03**: Views over time line chart (last 30 days)
- [ ] **DASH-04**: Engagement rate over time line chart
- [ ] **DASH-05**: Posting frequency bar chart
- [ ] **DASH-06**: Account selector for multi-account filtering
- [ ] **DASH-07**: Hashtag performance table (hashtags from top-performing videos)

### Products

- [ ] **PROD-01**: User can add products with name, TikTok Shop URL, commission rate, and notes
- [ ] **PROD-02**: User can toggle products active/inactive
- [ ] **PROD-03**: Product detail page shows the most recently generated script
- [ ] **PROD-04**: Script displayed with hook (large bold), body (bullet points), CTA (highlighted box), hashtags (tag chips), duration, style notes
- [ ] **PROD-05**: Copy Full Script button copies hook+body+CTA+hashtags to clipboard with "Copied!" confirmation
- [ ] **PROD-06**: Product detail shows her videos tagged to that product with performance metrics

### Research

- [ ] **RSCH-01**: Competitor video grid per product sorted by views (thumbnail, creator, views, likes, engagement, link)
- [ ] **RSCH-02**: Trending patterns page with top creator patterns, hook styles, video lengths, hashtags per product
- [ ] **RSCH-03**: Product filter tabs on research page

### Settings

- [ ] **SETT-01**: Manage TikTok accounts (add, remove, toggle active)
- [ ] **SETT-02**: Pipeline status display (last run time, status, errors from pipeline_runs)
- [ ] **SETT-03**: Run Now button triggers pipeline manually

### Design

- [ ] **DSGN-01**: Dark editorial theme (#0A0A0F background, #FF4D6D coral accent, #F0EDE8 warm off-white text)
- [ ] **DSGN-02**: Persistent sidebar navigation across all pages
- [ ] **DSGN-03**: Skeleton loaders on all data-dependent pages
- [ ] **DSGN-04**: Mobile responsive layout (sidebar collapses to bottom nav)
- [ ] **DSGN-05**: Editorial typography with display font + clean body font pairing
- [ ] **DSGN-06**: Empty states with helpful instructions on all pages

## v2 Requirements

### Revenue Tracking

- **REV-01**: Manual commission entry per video or product
- **REV-02**: Revenue-per-video estimates on dashboard

### Advanced Analytics

- **ADV-01**: Cross-account comparative performance view
- **ADV-02**: Product lifecycle / trend velocity detection
- **ADV-03**: Best posting time analysis
- **ADV-04**: Retention proxy metrics (if Apify surfaces watch-time data)

### Automation

- **AUTO-01**: Nightly cron job (currently manual-only to save tokens)
- **AUTO-02**: Apify webhook callbacks for async pipeline

## Out of Scope

| Feature | Reason |
|---------|--------|
| Live AI calls from frontend | All Claude usage is nightly batch — cost control |
| Email notifications | In-app briefing only |
| Multi-user/team support | Single user app |
| Mobile native app | Web-first, mobile-readable |
| Real-time TikTok data | Manual pipeline trigger is sufficient |
| Video hosting or playback | Links to TikTok only |
| OAuth / social login | Email/password sufficient for single user |
| Full product CRUD (edit/delete) | Analytics-focused; products are a reference list, add + toggle is enough |
| Revenue/GMV tracking | Deferred to v2; she uses TikTok Shop dashboard currently |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 — Foundation | Pending |
| AUTH-02 | Phase 1 — Foundation | Pending |
| AUTH-03 | Phase 1 — Foundation | Pending |
| DSGN-01 | Phase 1 — Foundation | Pending |
| DSGN-02 | Phase 1 — Foundation | Pending |
| DSGN-05 | Phase 1 — Foundation | Pending |
| SETT-01 | Phase 2 — Database & Accounts | Pending |
| PIPE-02 | Phase 3 — Pipeline Apify Scraping | Pending |
| PIPE-03 | Phase 3 — Pipeline Apify Scraping | Pending |
| PIPE-08 | Phase 3 — Pipeline Apify Scraping | Pending |
| PIPE-09 | Phase 3 — Pipeline Apify Scraping | Pending |
| PIPE-04 | Phase 4 — Pipeline Claude Analysis | Pending |
| PIPE-05 | Phase 4 — Pipeline Claude Analysis | Pending |
| PIPE-06 | Phase 4 — Pipeline Claude Analysis | Pending |
| PIPE-07 | Phase 4 — Pipeline Claude Analysis | Pending |
| PIPE-01 | Phase 5 — Pipeline Trigger & Status | Pending |
| SETT-02 | Phase 5 — Pipeline Trigger & Status | Pending |
| SETT-03 | Phase 5 — Pipeline Trigger & Status | Pending |
| BREF-01 | Phase 6 — Morning Briefing | Pending |
| BREF-02 | Phase 6 — Morning Briefing | Pending |
| BREF-03 | Phase 6 — Morning Briefing | Pending |
| BREF-04 | Phase 6 — Morning Briefing | Pending |
| BREF-05 | Phase 6 — Morning Briefing | Pending |
| BREF-06 | Phase 6 — Morning Briefing | Pending |
| BREF-07 | Phase 6 — Morning Briefing | Pending |
| DASH-01 | Phase 7 — Channel Dashboard | Pending |
| DASH-02 | Phase 7 — Channel Dashboard | Pending |
| DASH-03 | Phase 7 — Channel Dashboard | Pending |
| DASH-04 | Phase 7 — Channel Dashboard | Pending |
| DASH-05 | Phase 7 — Channel Dashboard | Pending |
| DASH-06 | Phase 7 — Channel Dashboard | Pending |
| DASH-07 | Phase 7 — Channel Dashboard | Pending |
| PROD-01 | Phase 8 — Products & Scripts | Pending |
| PROD-02 | Phase 8 — Products & Scripts | Pending |
| PROD-03 | Phase 8 — Products & Scripts | Pending |
| PROD-04 | Phase 8 — Products & Scripts | Pending |
| PROD-05 | Phase 8 — Products & Scripts | Pending |
| PROD-06 | Phase 8 — Products & Scripts | Pending |
| RSCH-01 | Phase 9 — Research | Pending |
| RSCH-02 | Phase 9 — Research | Pending |
| RSCH-03 | Phase 9 — Research | Pending |
| DSGN-03 | Phase 10 — Polish & Mobile | Pending |
| DSGN-04 | Phase 10 — Polish & Mobile | Pending |
| DSGN-06 | Phase 10 — Polish & Mobile | Pending |

**Coverage:**
- v1 requirements: 37 total
- Mapped to phases: 37
- Unmapped: 0

---
*Requirements defined: 2026-05-21*
*Last updated: 2026-05-21 after roadmap creation — traceability populated*
