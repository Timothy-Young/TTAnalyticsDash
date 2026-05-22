---
phase: 02-database-accounts
plan: "01"
subsystem: database
tags: [supabase, postgres, rls, sql, schema, migrations]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: Next.js 14 project scaffold with Supabase packages installed
provides:
  - Complete 7-table PostgreSQL schema SQL migration file at supabase/migrations/20260522_initial_schema.sql
  - FK constraint ordering pattern (deferred ALTER TABLE ADD CONSTRAINT)
  - RLS policy pattern for single-user app (authenticated_all FOR ALL TO authenticated)
  - JSONB array column defaults pattern (DEFAULT '[]')
affects:
  - 02-02-accounts-ui (reads tiktok_accounts table)
  - 03-pipeline (writes to all 7 tables)
  - 04-briefing (reads briefings, scripts tables)
  - 05-products (reads/writes products table)
  - 06-competitor-research (reads competitor_videos table)
  - 07-dashboard (reads videos, briefings, pipeline_runs tables)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Deferred FK: declare nullable UUID column, then ALTER TABLE ADD CONSTRAINT after referenced table exists"
    - "RLS single-user: FOR ALL TO authenticated USING (true) WITH CHECK (true)"
    - "JSONB arrays: NOT NULL DEFAULT '[]' prevents null checks throughout application"
    - "Upsert key: tiktok_video_id TEXT NOT NULL UNIQUE enables ON CONFLICT DO UPDATE"

key-files:
  created:
    - supabase/migrations/20260522_initial_schema.sql
  modified: []

key-decisions:
  - "7 tables not 6: videos and competitor_videos are separate tables (different Apify source, different fields, different query patterns)"
  - "Deferred FK pattern chosen over forward-declaration to allow single migration file with no ordering issues"
  - "RLS policy uses authenticated role not auth.uid() — single-user app, row ownership columns would add cost with no selectivity benefit"
  - "Pipeline run FKs on briefings and scripts are nullable with SET NULL on delete — preserves briefing history if run record is pruned"

patterns-established:
  - "Migration pattern: write SQL file first, then apply via MCP — enables version control and reproducibility"
  - "JSONB default pattern: all array columns use NOT NULL DEFAULT '[]' — eliminates null-coalescing in application code"

requirements-completed:
  - SETT-01

# Metrics
duration: 10min
completed: 2026-05-22
---

# Phase 2 Plan 01: Initial Database Schema Summary

**7-table PostgreSQL schema with RLS, deferred FK constraints, 8 performance indexes, and JSONB array defaults — migration SQL written and committed, pending manual application to Supabase**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-05-22T12:50:00Z
- **Completed:** 2026-05-22T12:56:07Z
- **Tasks:** 2 of 3 complete (Task 3 blocked — see User Setup Required)
- **Files modified:** 1

## Accomplishments

- Complete migration SQL written covering all 7 tables in FK-safe order
- Deferred FK pattern applied: `videos.product_id` and `briefings/scripts.pipeline_run_id` added via `ALTER TABLE ADD CONSTRAINT` after referenced tables exist
- 8 performance indexes created covering account_id, posted_at, product_id, and views columns
- RLS enabled on all 7 tables with `authenticated_all` policy blocking unauthenticated anon key access
- 7 JSONB array columns all have `DEFAULT '[]'` eliminating null-coalescing in application code

## Task Commits

1. **Task 2: Write migration SQL file** - `0dcc4a3` (chore)

Task 1 (checkpoint:human-verify) — treated as pre-approved per orchestrator instruction (no SUPABASE_URL in .env.local to conflict against).

Task 3 (apply migration via MCP) — blocked: Supabase MCP tools not available in parallel executor agent context. Requires manual application. See User Setup Required.

## Files Created/Modified

- `supabase/migrations/20260522_initial_schema.sql` — Complete DDL: 7 tables, 3 deferred FK constraints, 8 indexes, 7 RLS ENABLE statements, 7 RLS policies

## Decisions Made

- Used deferred FK pattern (nullable column + ALTER TABLE ADD CONSTRAINT) to allow all tables in a single migration file without ordering issues
- `tiktok_accounts` and `videos` both use SET NULL on FK delete — preserves orphaned video records for historical reporting even if account is removed
- `competitor_videos.product_id` uses CASCADE delete — competitor research is derivative data, no value in keeping it if the product is removed
- `scripts.product_id` uses CASCADE delete — scripts tied to deleted products have no utility
- `briefings.pipeline_run_id` and `scripts.pipeline_run_id` are nullable with SET NULL — briefing/script content is valuable independent of the run record

## Deviations from Plan

None - plan executed exactly as written. Task 3 is blocked by environment limitation (MCP unavailable in parallel executor), not a deviation.

## Issues Encountered

**Supabase MCP tools unavailable in parallel executor agent context.** The `mcp__supabase__apply_migration` tool call failed with "No such tool available." This is an environment limitation of the parallel worktree executor — MCP tools are stripped in this context.

The SQL migration file is committed and complete. Manual application via Supabase Dashboard SQL editor is required.

## User Setup Required

**The database schema must be applied manually to Supabase.**

The migration SQL is at: `supabase/migrations/20260522_initial_schema.sql`

Steps:
1. Open your Supabase project dashboard at https://app.supabase.com
2. Navigate to **SQL Editor** (left sidebar)
3. Click **New query**
4. Copy the full contents of `supabase/migrations/20260522_initial_schema.sql`
5. Paste into the SQL editor and click **Run**
6. Verify success: navigate to **Table Editor** — you should see 7 tables: `tiktok_accounts`, `videos`, `products`, `competitor_videos`, `briefings`, `scripts`, `pipeline_runs`
7. Verify RLS: click any table > **RLS** tab — confirm "Row Level Security is enabled" and policy "authenticated_all" is listed

If you see "relation already exists" errors (partial prior run): run this cleanup first in the SQL editor, then re-apply the migration:
```sql
DROP TABLE IF EXISTS scripts CASCADE;
DROP TABLE IF EXISTS briefings CASCADE;
DROP TABLE IF EXISTS pipeline_runs CASCADE;
DROP TABLE IF EXISTS competitor_videos CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS videos CASCADE;
DROP TABLE IF EXISTS tiktok_accounts CASCADE;
```

After applying the migration, also set your environment variables in `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```
Both values are available in: Supabase Dashboard > Project Settings > API

## Threat Surface Scan

No new network endpoints or auth paths introduced. The migration creates database tables only. All tables are protected by RLS from the start — no window of unprotected access.

Threat T-02-01 (anon key exposure) is mitigated: RLS ENABLE + authenticated_all policy applied to all 7 tables in the same migration that creates them.

## Next Phase Readiness

- Schema SQL is complete and version-controlled — ready for 02-02 (accounts UI) once migration is applied
- Phase 02-02 can proceed once user confirms migration applied and .env.local is populated
- Phase 03 (pipeline) depends on all 7 tables existing with correct UNIQUE constraints for upsert support

**Blocker for 02-02:** `tiktok_accounts` table must exist in Supabase before account management UI can be tested end-to-end.

---
*Phase: 02-database-accounts*
*Completed: 2026-05-22*
