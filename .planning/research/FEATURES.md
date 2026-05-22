# Feature Landscape: TikTok Shop Affiliate Analytics Dashboard

**Domain:** TikTok creator analytics / affiliate performance tooling
**Researched:** 2026-05-21
**Confidence:** MEDIUM — based on training knowledge of TikTok creator ecosystem (no live web search available). Core feature patterns are stable and well-documented; specific new TikTok Shop API features should be validated at build time.

---

## Table Stakes

Features present in every serious creator analytics tool. Missing = the tool feels incomplete or amateurish.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Video performance metrics (views, likes, comments, shares) | Core engagement loop — creators check these daily | Low | Already in spec via channel dashboard |
| Follower count + trend line | Growth health signal | Low | Should show delta vs prior 7/30 days, not just absolute |
| Engagement rate per video | Views alone are misleading; ER reveals quality | Low | Calculated field: (likes+comments+shares)/views |
| Top-performing videos list | Identify what to repeat | Low | Already in spec |
| Best posting time visibility | Reduces guesswork on scheduling | Medium | Requires aggregation of per-video publish time vs performance |
| Per-account view (multi-account) | Any tool managing multiple accounts needs account switcher | Low | Already in spec |
| Historical trend charts | Single-point data is useless without trend | Medium | 7d, 30d, 90d views minimum |
| Content calendar / posting schedule | Creators plan ahead | Medium | At minimum, a "what to film today" list — already in spec via briefing |
| Product-to-video linkage | Affiliate requires knowing which video drove which product sales | High | Central to this tool's value — spec covers product management but link tracking deserves explicit attention |

---

## Differentiators

Features that separate pro tools from generic dashboards. Not universally expected, but highly valued by experienced creators.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Nightly AI briefing with specific action items | Replaces 30 min of manual analysis each morning | High | Already in spec — this IS the core differentiator |
| Competitor video pattern analysis per product | Reveals hooks, formats, and posting times that work for similar products | High | Already in spec — rare in general tools |
| AI-generated scripts with hook/body/CTA structure | Removes blank-page problem for daily posting | High | Already in spec |
| Win/warning/opportunity framing | Surfaces what matters instantly — not just data dumps | Medium | Already in spec; the framing matters as much as the data |
| Filming schedule generated from data | Turns analysis into a to-do list | Medium | Already in spec |
| Hashtag performance tracking | Identifies which hashtag clusters drive discovery | Medium | Partially covered via script generation; worth tracking independently |
| Video hook effectiveness score | Hook quality is the #1 predictor of watch-through; isolating it is valuable | High | Not in spec — see "Gaps" section |
| Retention proxy metric | Watch time / completion rate signals content quality beyond surface engagement | High | Requires Apify to surface this data; worth checking if available |
| Revenue-per-video estimate | Affiliate creators care about GMV, not just views | High | Requires commission rate data; not in spec — see "Gaps" section |
| Trend velocity detection | Identifies products gaining momentum before they peak | High | Not in spec; could be a future differentiator |
| Cross-account comparative performance | Are her beauty posts outperforming fitness? Informs focus decisions | Medium | Not in spec but natural extension of multi-account |
| Niche/tag trend feed | What hashtags and sounds are rising in beauty/skincare right now | Medium | Not in spec; would require broader scraping |

---

## Anti-Features

Features to explicitly NOT build for this user and context.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Onboarding tutorials / tooltips | She is experienced — treat her like a pro, not a beginner | Clean empty states with data-first instructions |
| Vanity metric celebrations ("Congrats on 1K views!") | Patronizing to an experienced creator | Show the data; let her draw conclusions |
| Scheduling / auto-posting | Out of scope; adds API complexity and TikTok ToS risk | Link to filming schedule in briefing only |
| DM / comment management | Creator management tools (Later, Hootsuite) own this; it's a different product | Stay in analytics lane |
| Audience demographics breakdown | Useful but requires TikTok official API access; Apify cannot surface this reliably | Use video performance as proxy |
| Sound / music trending feed | Platform-level feature (TikTok Creative Center covers this) | Reference Creative Center in briefing when relevant |
| Generic "tips for growth" content | Condescending; she knows TikTok | AI briefing should be data-driven, not tutorial-flavored |
| Push notifications / email alerts | Out of scope per PROJECT.md | In-app briefing is the notification |
| Team collaboration features | Single user — adds complexity with zero value | Hard-code single user assumption |
| Public-facing profile or sharing | Private tool by design | No sharing, no export-to-social features |
| A/B testing framework | Requires controlled posting; not feasible for a single creator | Instead, retrospectively identify patterns in what performed vs didn't |
| Live real-time data | Nightly cadence is sufficient; real-time adds cost and complexity | Manual trigger for on-demand refresh |

---

## Feature Dependencies

Dependencies that matter for build order:

```
Supabase Auth
  └── Multi-account support (accounts table)
        └── Channel performance dashboard (per-account KPIs)
              └── Top videos list
                    └── Video-to-product linkage

Product management (CRUD)
  └── Per-product AI scripts
  └── Competitor research per product
        └── Nightly pipeline (Apify scrape → Claude analysis)
              └── Morning briefing (wins, opportunities, warnings, schedule)

Nightly pipeline
  └── Morning briefing (pipeline must run before briefing has data)
  └── Hashtag tracking (requires pipeline to collect hashtag data)
```

Critical path: Auth → Accounts → Products → Pipeline → Briefing. Everything else is parallel after the pipeline exists.

---

## Gaps in the Current Spec

Features that an experienced TikTok Shop affiliate creator would likely want that are not explicitly covered:

### 1. Revenue / GMV Tracking
**What's missing:** The spec tracks views and engagement but not affiliate revenue. An experienced creator's primary KPI is GMV (Gross Merchandise Value) — how much product she's actually sold.

**Why it matters:** Views without revenue context is vanity. If a video gets 5K views but drives $800 in commissions, that's the number she needs.

**Complexity:** High — requires either manual entry of commission data or integration with TikTok Shop affiliate dashboard (which has no public API; scraping is fragile). Recommend adding a manual commission entry field to the product/video model so she can log revenue per video.

**Recommendation:** Add a simple manual GMV/commission field per video. Even rough data is better than none.

---

### 2. Hook Performance Pattern Recognition
**What's missing:** The spec generates hooks via AI but doesn't track which hook styles (question, shock stat, story opener, product demo) perform best for her specific audience.

**Why it matters:** After 6+ months of daily posting, she has a data-rich history. Surfacing "your question-hook videos average 2x the engagement of demo-hook videos" is extremely actionable.

**Complexity:** Medium — requires tagging hook type on each video (could be AI-inferred from script) and aggregating engagement by hook type.

**Recommendation:** Add hook_type field to video records. Claude can infer it during nightly analysis at no extra cost.

---

### 3. Posting Frequency vs Performance Correlation
**What's missing:** Does posting twice in a day hurt the second video's performance? Is her 7am post or 7pm post stronger?

**Why it matters:** Daily posters need to know if cadence helps or cannibalizes views. Most tools show best time to post as a generic recommendation; she needs it data-driven from her own history.

**Complexity:** Medium — requires timestamp-level analysis in the nightly pipeline.

**Recommendation:** Include in nightly briefing as a standing "posting pattern" insight section.

---

### 4. Product Lifecycle Awareness
**What's missing:** TikTok Shop products go through a hype cycle — trending, saturated, dead. There's no indication in the spec of a product status or lifecycle signal.

**Why it matters:** Continuing to post about a saturated product wastes effort. Identifying rising products early is a competitive advantage.

**Complexity:** Medium — competitor scraping per product already exists; adding a "trend signal" (rising/stable/declining view counts on competitor videos) to the nightly pipeline is achievable.

**Recommendation:** Add a trend_signal field to the product model, updated nightly from competitor data.

---

### 5. Cross-Niche Performance Comparison
**What's missing:** She runs beauty, fitness/running, and redhead content. There's no explicit cross-account insight showing which niche is growing vs plateauing.

**Why it matters:** If fitness is trending while beauty is flat, she may want to shift posting weight. This is a strategic question only visible when accounts are compared.

**Complexity:** Low — data is already there (multi-account); it's a dashboard aggregation view.

**Recommendation:** Add a single cross-account summary panel to the briefing or a dedicated "portfolio view" page.

---

## MVP Recommendation

The spec is already well-scoped for an MVP. Do not add the gap features to Phase 1-2. Suggested prioritization:

**Build first (Phases 1-3):**
- Auth + multi-account skeleton
- Product CRUD
- Nightly pipeline (Apify + Claude)
- Morning briefing page
- Channel performance dashboard

**Build next (Phases 4-5):**
- Per-product scripts
- Competitor research views
- Hook type tagging (low cost, high value)

**Defer until validated (Phase 6+):**
- Manual GMV/commission entry
- Cross-niche portfolio view
- Posting frequency correlation analysis
- Product lifecycle / trend signal

**Never build:**
- Everything in Anti-Features above

---

## Confidence Notes

| Area | Confidence | Basis |
|------|------------|-------|
| Table stakes features | HIGH | Standard across all creator analytics tools (TikTok Analytics, Sprout, Later, Metricool — all share this baseline) |
| Differentiators | MEDIUM | Based on knowledge of the gap between generic tools and what affiliate creators need; no live competitor research performed |
| Anti-features | HIGH | Informed by project spec's explicit out-of-scope list + general creator tool UX patterns |
| Gap analysis | MEDIUM | Domain reasoning from creator workflow knowledge; gaps are plausible but should be validated with the actual user |
| Revenue/GMV gap | MEDIUM | TikTok Shop affiliate dashboard exists but API availability should be verified at build time |

---

## Sources

- Training knowledge: TikTok Creator Marketplace, TikTok Analytics native dashboard feature set
- Training knowledge: Creator tools competitive landscape (Later, Metricool, Sprout Social, Iconosquare, Social Blade, Pentos)
- Training knowledge: TikTok Shop affiliate program structure and commission reporting
- Project context: `.planning/PROJECT.md` (2026-05-21)
- Note: No live web search was performed. Features landscape for this domain is stable; TikTok Shop API availability should be re-verified at implementation time.
