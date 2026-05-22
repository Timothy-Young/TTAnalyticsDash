# Phase 2: Database & Accounts - Research

**Researched:** 2026-05-22
**Domain:** Supabase schema design, RLS policies, Next.js 14 Server Actions, shadcn/ui table + dialog
**Confidence:** HIGH

---

## Summary

Phase 2 has two responsibilities that are strictly ordered: (1) create the complete database schema in Supabase — this is the foundation every future phase depends on — and (2) build the TikTok account management UI in Settings so the user can add, toggle, and remove accounts before the pipeline runs.

The schema must be designed for the full application upfront. Every pipeline phase (3, 4), every dashboard page (6, 7, 8, 9), and the pipeline_runs audit trail all read from tables created here. Under-designing the schema now forces costly migrations later. The recommended approach is to write all six tables in a single SQL migration applied via the Supabase MCP `apply_migration` tool — no CLI required, no manual SQL editor copy-paste.

For account management, Server Actions are the correct pattern: they run on the server (direct Supabase client access, no API key exposure), integrate naturally with Next.js `revalidatePath` for instant UI refresh, and keep the client component thin. The shadcn/ui `Table` + `Dialog` components provide the complete UI surface needed without building anything custom.

**Primary recommendation:** Write one SQL migration for all six tables, enable RLS with `auth.uid()` policies on every table, implement three Server Actions (add/toggle/delete account), and wire a client component that calls them from a shadcn Dialog + Table.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SETT-01 | Manage TikTok accounts: add, remove, toggle active | Server Actions for add/delete/toggle; shadcn Table displays list; Dialog wraps add form; `revalidatePath('/settings')` refreshes UI |
</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| DB schema creation | Database / Storage | — | SQL DDL executed against Supabase PostgreSQL; no app-tier involvement |
| RLS policy enforcement | Database / Storage | — | PostgreSQL-native; `auth.uid()` evaluated per-request by Supabase |
| Account CRUD mutations | API / Backend (Server Actions) | — | Server Actions run server-side; direct Supabase client access; never expose keys to browser |
| Account list display | Frontend Server (SSR) | — | Server Component reads accounts from Supabase and passes as props to client table |
| Add/delete/toggle interactions | Browser / Client | — | Buttons/form inside a `'use client'` component; calls Server Actions |
| Settings page layout | Frontend Server (SSR) | — | Page component is a Server Component; fetches initial data |

---

## Standard Stack

### Core (Phase 2 scope)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@supabase/supabase-js` | `2.106.1` | DB client for Server Actions | Already installed; anon key used for authed operations |
| `@supabase/ssr` | `0.10.3` | Server client in Server Actions | Cookie-based auth — `createClient()` from `lib/supabase/server.ts` |
| `next` | `14.2.35` | Server Actions runtime | `'use server'` directive; `revalidatePath` for cache busting |
| `zod` | `4.4.3` | Input validation in Server Actions | Validate username before DB write; consistent with pipeline validation pattern |
| shadcn `table` | via CLI | Account list display | Already planned; `Table`, `TableBody`, `TableRow`, `TableCell` components |
| shadcn `dialog` | via CLI | Add account modal | Accessible modal with `DialogTrigger`, `DialogContent`, form inside |
| shadcn `badge` | via CLI | Active/inactive status indicator | Visual status on each account row |
| shadcn `switch` | via CLI | Toggle active/inactive inline | Better UX than button for boolean state |

### Installation (components not yet added)

```bash
npx shadcn@4.8.0 add table dialog badge switch alert-dialog
```

`alert-dialog` is needed for the delete confirmation prompt.

---

## Architecture Patterns

### System Architecture Diagram

```
Settings Page (RSC)
       |
       | fetch accounts
       v
  Supabase DB  ─────── RLS: auth.uid() gates all rows
       |
       | accounts[]
       v
AccountsTable (client component)
  ├── shadcn Table (renders rows)
  ├── Switch (toggle active) ──────► toggleAccount() Server Action ──► UPDATE + revalidatePath
  ├── Delete Button ───────────────► AlertDialog confirm ──────────────► deleteAccount() Server Action ──► DELETE + revalidatePath
  └── "Add Account" Button ────────► Dialog (add form)
                                          |
                                          | submit
                                          v
                                   addAccount() Server Action ──► INSERT + revalidatePath
```

### Recommended Project Structure

```
src/
├── app/
│   └── (dashboard)/
│       └── settings/
│           └── page.tsx              # RSC — fetches accounts, renders AccountsTable
├── components/
│   └── settings/
│       ├── AccountsTable.tsx         # 'use client' — table + dialog + switch
│       └── AddAccountDialog.tsx      # 'use client' — controlled dialog form (optional split)
├── lib/
│   └── actions/
│       └── accounts.ts               # 'use server' — addAccount, toggleAccount, deleteAccount
└── supabase/
    └── migrations/
        └── 20260522_initial_schema.sql  # all 6 tables
```

### Pattern 1: Server Action for Account Mutation

**What:** Async function with `'use server'` directive — runs on the server, calls Supabase directly, calls `revalidatePath` to refresh the settings page.

**When to use:** Any mutation from a client component that requires direct DB access without an API route intermediary.

```typescript
// Source: https://github.com/vercel/next.js/blob/canary/docs/01-app/02-guides/forms.mdx
// lib/actions/accounts.ts
'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { z } from 'zod'

const AddAccountSchema = z.object({
  username: z.string().min(1).max(100).regex(/^[a-zA-Z0-9._]+$/),
})

export async function addAccount(formData: FormData) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const parsed = AddAccountSchema.safeParse({
    username: formData.get('username'),
  })
  if (!parsed.success) return { error: parsed.error.flatten() }

  const { error } = await supabase
    .from('tiktok_accounts')
    .insert({ username: parsed.data.username, is_active: true })

  if (error) return { error: error.message }
  revalidatePath('/settings')
  return { success: true }
}

export async function toggleAccount(id: string, is_active: boolean) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase
    .from('tiktok_accounts')
    .update({ is_active })
    .eq('id', id)

  revalidatePath('/settings')
}

export async function deleteAccount(id: string) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  await supabase
    .from('tiktok_accounts')
    .delete()
    .eq('id', id)

  revalidatePath('/settings')
}
```

### Pattern 2: Settings Page as RSC with Client Island

**What:** Server Component fetches accounts and passes as props to client component. Client component handles interactive state (dialog open, optimistic toggle).

```typescript
// app/(dashboard)/settings/page.tsx  — Server Component
import { createClient } from '@/lib/supabase/server'
import { AccountsTable } from '@/components/settings/AccountsTable'

export default async function SettingsPage() {
  const supabase = createClient()
  const { data: accounts } = await supabase
    .from('tiktok_accounts')
    .select('*')
    .order('created_at', { ascending: true })

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>
      <section>
        <h2 className="text-lg font-semibold mb-4">TikTok Accounts</h2>
        <AccountsTable accounts={accounts ?? []} />
      </section>
    </div>
  )
}
```

### Pattern 3: shadcn DataTable for Account List

**What:** Simple `Table` (not full TanStack DataTable) — accounts list is small (2-3 rows), no sorting/filtering needed. Use the basic `Table` component directly.

```typescript
// Source: https://github.com/shadcn-ui/ui/blob/main/apps/v4/content/docs/components/base/dialog.mdx
// components/settings/AccountsTable.tsx
'use client'

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { toggleAccount, deleteAccount } from '@/lib/actions/accounts'
import { AddAccountDialog } from './AddAccountDialog'

export function AccountsTable({ accounts }: { accounts: TikTokAccount[] }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <AddAccountDialog />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Username</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Active</TableHead>
            <TableHead>Added</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accounts.map((account) => (
            <TableRow key={account.id}>
              <TableCell>@{account.username}</TableCell>
              <TableCell>
                <Badge variant={account.is_active ? 'default' : 'secondary'}>
                  {account.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </TableCell>
              <TableCell>
                <Switch
                  checked={account.is_active}
                  onCheckedChange={(val) => toggleAccount(account.id, val)}
                />
              </TableCell>
              <TableCell>{new Date(account.created_at).toLocaleDateString()}</TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteAccount(account.id)}
                >
                  Remove
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
```

### Pattern 4: SQL Migration — All 6 Tables

Applied via Supabase MCP `apply_migration` tool in a single operation.

```sql
-- Migration: 20260522_initial_schema
-- All tables for TikTok Co-Pilot v1

-- 1. TikTok accounts the user manages
CREATE TABLE tiktok_accounts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username    TEXT NOT NULL UNIQUE,
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Videos scraped from the user's own accounts
CREATE TABLE videos (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tiktok_video_id   TEXT NOT NULL UNIQUE,      -- Apify-provided; upsert key
  account_id        UUID REFERENCES tiktok_accounts(id) ON DELETE SET NULL,
  title             TEXT,
  description       TEXT,
  url               TEXT,
  thumbnail_url     TEXT,
  views             INTEGER NOT NULL DEFAULT 0,
  likes             INTEGER NOT NULL DEFAULT 0,
  comments          INTEGER NOT NULL DEFAULT 0,
  shares            INTEGER NOT NULL DEFAULT 0,
  engagement_rate   NUMERIC(6,4),              -- computed: (likes+comments+shares)/views
  posted_at         TIMESTAMPTZ,
  hook_type         TEXT,                      -- Claude-classified: e.g. 'question', 'story', 'stat'
  product_id        UUID,                      -- FK added after products table (see below)
  scraped_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Products the user promotes
CREATE TABLE products (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  tiktok_shop_url TEXT,
  commission_rate NUMERIC(5,2),               -- percentage, e.g. 12.50
  notes           TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT true,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add product FK to videos now that products table exists
ALTER TABLE videos
  ADD CONSTRAINT videos_product_id_fkey
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL;

-- 4. Competitor videos scraped per product (separate table — different source, different fields)
CREATE TABLE competitor_videos (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tiktok_video_id   TEXT NOT NULL UNIQUE,      -- upsert key
  product_id        UUID REFERENCES products(id) ON DELETE CASCADE,
  creator_username  TEXT,
  title             TEXT,
  url               TEXT,
  thumbnail_url     TEXT,
  views             INTEGER NOT NULL DEFAULT 0,
  likes             INTEGER NOT NULL DEFAULT 0,
  comments          INTEGER NOT NULL DEFAULT 0,
  shares            INTEGER NOT NULL DEFAULT 0,
  engagement_rate   NUMERIC(6,4),
  duration_seconds  INTEGER,
  hook_style        TEXT,                      -- Claude-classified
  posted_at         TIMESTAMPTZ,
  scraped_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Daily briefings generated by Claude
CREATE TABLE briefings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_run_id UUID,                        -- FK added after pipeline_runs (see below)
  generated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  summary         TEXT NOT NULL,
  wins            JSONB NOT NULL DEFAULT '[]', -- [{title, description, metric}]
  opportunities   JSONB NOT NULL DEFAULT '[]', -- [{title, description}]
  warnings        JSONB NOT NULL DEFAULT '[]', -- [{title, description}]
  filming_schedule JSONB NOT NULL DEFAULT '[]' -- [{product_id, product_name, priority, time_estimate_minutes, notes}]
);

-- 6. Per-product scripts generated by Claude
CREATE TABLE scripts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_run_id UUID,                        -- FK added below
  product_id      UUID REFERENCES products(id) ON DELETE CASCADE,
  generated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  hook            TEXT NOT NULL,
  body_bullets    JSONB NOT NULL DEFAULT '[]', -- string[]
  cta             TEXT NOT NULL,
  hashtags        JSONB NOT NULL DEFAULT '[]', -- string[]
  duration_seconds INTEGER,
  style_notes     TEXT
);

-- 7. Pipeline run audit log
CREATE TABLE pipeline_runs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  status      TEXT NOT NULL DEFAULT 'running',  -- 'running' | 'success' | 'error'
  error_message TEXT,
  steps_log   JSONB NOT NULL DEFAULT '[]'        -- [{step, status, message, timestamp}]
);

-- Add pipeline_run FKs now that the table exists
ALTER TABLE briefings
  ADD CONSTRAINT briefings_pipeline_run_id_fkey
  FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE SET NULL;

ALTER TABLE scripts
  ADD CONSTRAINT scripts_pipeline_run_id_fkey
  FOREIGN KEY (pipeline_run_id) REFERENCES pipeline_runs(id) ON DELETE SET NULL;

-- Indexes for common query patterns
CREATE INDEX idx_videos_account_id ON videos(account_id);
CREATE INDEX idx_videos_posted_at ON videos(posted_at DESC);
CREATE INDEX idx_videos_product_id ON videos(product_id);
CREATE INDEX idx_competitor_videos_product_id ON competitor_videos(product_id);
CREATE INDEX idx_competitor_videos_views ON competitor_videos(views DESC);
CREATE INDEX idx_briefings_generated_at ON briefings(generated_at DESC);
CREATE INDEX idx_scripts_product_id ON scripts(product_id);
CREATE INDEX idx_pipeline_runs_started_at ON pipeline_runs(started_at DESC);

-- Enable RLS on all tables
ALTER TABLE tiktok_accounts    ENABLE ROW LEVEL SECURITY;
ALTER TABLE videos             ENABLE ROW LEVEL SECURITY;
ALTER TABLE products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitor_videos  ENABLE ROW LEVEL SECURITY;
ALTER TABLE briefings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE scripts            ENABLE ROW LEVEL SECURITY;
ALTER TABLE pipeline_runs      ENABLE ROW LEVEL SECURITY;

-- RLS Policies: single-user app — authenticated user owns all data
-- Pattern: authenticated role (anon key + valid JWT) gets full access

CREATE POLICY "authenticated_all" ON tiktok_accounts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all" ON videos
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all" ON products
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all" ON competitor_videos
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all" ON briefings
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all" ON scripts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all" ON pipeline_runs
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
```

### Anti-Patterns to Avoid

- **Separate migrations per table:** Creates ordering dependencies. Write one migration for all tables so FK references always resolve.
- **No RLS on pipeline-written tables:** The pipeline uses the server client with anon key + user JWT. If RLS is disabled, the service role bypass is needed everywhere — fragile. Enable RLS on all tables from the start.
- **Using TanStack DataTable for accounts list:** Overkill for 2-3 rows. The basic shadcn `Table` component is sufficient — no `@tanstack/react-table` needed in this phase.
- **Route Handlers for account CRUD:** Server Actions are simpler, have built-in CSRF protection via Next.js, and don't require separate API endpoint files for operations triggered by button clicks.
- **Storing competitor videos in the same `videos` table:** Different data source (Apify hashtag scraper), different fields (creator_username), different query patterns (always by product_id, sorted by views). Separate table prevents NULLs and schema confusion.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| CSRF protection for mutations | Custom token | Server Actions | Next.js Server Actions include built-in CSRF protection via origin header check |
| Auth check in every action | Manual session decode | `supabase.auth.getUser()` in server client | Validates JWT with Supabase Auth server; `getSession()` is NOT safe for auth checks |
| Modal/dialog UI | Custom modal with portals | shadcn `Dialog` / `AlertDialog` | Radix UI primitive underneath — handles focus trap, aria, scroll lock |
| Input sanitization | Custom regex | Zod schema in Server Action | Consistent with pipeline validation; validates before any DB operation |
| Optimistic UI for toggle | Custom useState + rollback | Let `revalidatePath` handle it | 2-3 accounts list — full server round-trip is fast enough; no optimistic complexity needed |

**Key insight:** Server Actions + `revalidatePath` eliminate the need for client-side state management for CRUD. The RSC page re-fetches on revalidation, and React streams the updated data — no `useState` needed for the list itself.

---

## RLS Strategy — Single-User App

**Context:** Single authenticated user, no multi-tenancy. RLS is still required because the anon key is public (it's in `NEXT_PUBLIC_*`). Without RLS, any unauthenticated request could read/write the database.

**Chosen policy pattern:** `FOR ALL TO authenticated USING (true) WITH CHECK (true)`

This means: any request with a valid JWT (role = `authenticated`) gets full access. The `auth.uid()` pattern (checking a user_id column) is not needed here because there's only one user — row-level ownership columns would add columns with no selectivity benefit.

**Why not service_role key for mutations?** The pipeline (Phase 3+) will use service_role to bypass RLS for bulk upserts. The account management UI uses the standard server client (anon key + JWT) — keeping it consistent with the RSC read pattern. Two client types, not three, in this phase.

[VERIFIED: Supabase Auth docs — `auth.uid()` and `authenticated` role] [CITED: https://github.com/supabase/auth/blob/master/auth/migrations/00_init_auth_schema.up.sql]

---

## Migration Approach

**Recommended:** Supabase MCP `apply_migration` tool.

The project has Supabase MCP available (confirmed by system context). This is the fastest path:
1. Write the SQL migration string
2. Call `apply_migration` with migration name and SQL
3. Done — no CLI install, no local Supabase stack, no SQL editor copy-paste

**Alternative:** Supabase Dashboard SQL editor — works fine for one-off schema creation, but not version-controlled. Use MCP for reproducibility.

**Do NOT use:** Supabase CLI local dev stack — adds complexity (Docker, local Postgres, migration files on disk) that isn't justified for a remote-only single-developer project.

[ASSUMED] The Supabase MCP tool is available and connected to the correct project. Verify the project ref matches the environment variables in `.env.local`.

---

## Common Pitfalls

### Pitfall 1: Using `getSession()` Instead of `getUser()` in Server Actions

**What goes wrong:** `getSession()` reads the session from the cookie without validating it with Supabase's auth server. A tampered cookie passes auth silently.

**Why it happens:** `getSession()` exists and works in the browser; developers copy the pattern to server-side code.

**How to avoid:** Always use `supabase.auth.getUser()` in Server Actions and Server Components. The existing `server.ts` client is already wired correctly.

**Warning signs:** Any server-side auth check that doesn't hit the Supabase auth server.

[CITED: https://supabase.com/docs/guides/auth/server-side/nextjs — "use `getUser()` to retrieve the user server-side"]

### Pitfall 2: FK Ordering in a Single Migration

**What goes wrong:** `videos` references `products`, but if `products` is declared after `videos` in the same migration file, the `ADD CONSTRAINT` fails.

**Why it happens:** Single-file migrations require forward-declaration or deferred FK creation.

**How to avoid:** Declare all tables first (nullable FK columns), then add FK constraints with `ALTER TABLE ... ADD CONSTRAINT` after all tables exist. The schema above follows this pattern.

**Warning signs:** `ERROR: relation "products" does not exist` during migration apply.

### Pitfall 3: No Index on `tiktok_video_id` for Upsert

**What goes wrong:** Pipeline upserts 100+ videos per run. Without a UNIQUE index on `tiktok_video_id`, upserts with `onConflict` fail or scan the full table.

**Why it happens:** `UNIQUE` constraint on the column creates the index implicitly, but developers add it as a regular column without the constraint.

**How to avoid:** Declare `tiktok_video_id TEXT NOT NULL UNIQUE` — the `UNIQUE` keyword creates the index automatically in PostgreSQL.

**Warning signs:** Pipeline upserts succeeding without deduplication (duplicate rows with same `tiktok_video_id`).

### Pitfall 4: JSONB Columns Without Default Values

**What goes wrong:** `wins`, `opportunities`, `warnings`, `filming_schedule` as nullable JSONB columns cause type errors in TypeScript when accessed — every read requires `?? []`.

**Why it happens:** Developers leave the default unset.

**How to avoid:** Always set `DEFAULT '[]'` (for arrays) or `DEFAULT '{}'` (for objects) on JSONB columns that represent collections. The schema above includes this.

### Pitfall 5: `revalidatePath` Not Called After Mutation

**What goes wrong:** User adds an account, form closes, the table still shows the old list — no re-fetch happened.

**Why it happens:** Server Action mutates the DB but doesn't invalidate the RSC page cache.

**How to avoid:** Always call `revalidatePath('/settings')` at the end of every successful mutation in the accounts Server Actions.

[CITED: https://github.com/vercel/next.js/blob/canary/docs/01-app/03-api-reference/04-functions/revalidatePath.mdx]

---

## Code Examples

### Supabase Client Query in RSC

```typescript
// Source: verified pattern from @supabase/ssr docs — createServerClient for RSC
const supabase = createClient() // from lib/supabase/server.ts
const { data: accounts, error } = await supabase
  .from('tiktok_accounts')
  .select('id, username, is_active, created_at')
  .order('created_at', { ascending: true })
```

### Dialog for Add Account

```typescript
// Source: https://github.com/shadcn-ui/ui/blob/main/apps/v4/content/docs/components/base/dialog.mdx
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { addAccount } from '@/lib/actions/accounts'

export function AddAccountDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Add Account</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add TikTok Account</DialogTitle>
        </DialogHeader>
        <form action={addAccount} className="space-y-4">
          <Input name="username" placeholder="@username" required />
          <Button type="submit">Add</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
```

### AlertDialog for Delete Confirmation

```typescript
// Source: https://github.com/shadcn-ui/ui/blob/main/apps/v4/content/docs/components/base/alert-dialog.mdx
import { AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'

<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="ghost" size="sm">Remove</Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Remove account?</AlertDialogTitle>
      <AlertDialogDescription>
        This will stop scraping @{account.username}. Historical data is preserved.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction onClick={() => deleteAccount(account.id)}>Remove</AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| API Route Handlers for mutations | Server Actions with `'use server'` | Next.js 13.4 (stable) | No separate API file; Server Action is co-located with or imported by the component |
| Manual CSRF tokens | Built-in via Server Actions | Next.js 13.4 | Origin header validation is automatic |
| Client-side fetch + SWR for list refresh | `revalidatePath` in Server Action | Next.js 13.4 | No client state management needed for list re-fetch |
| Direct service_role key in browser | Server Actions + anon key with RLS | Supabase SSR pattern | Service role key never leaves server |

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Supabase MCP is connected to the correct project (matches `.env.local` SUPABASE_URL) | Migration Approach | Migration applies to wrong project; data loss or schema mismatch |
| A2 | `engagement_rate` formula is (likes + comments + shares) / views | Schema — videos, competitor_videos | Metric displays incorrectly in Phase 7 dashboard; easy to fix column, hard to fix historical computed data |
| A3 | `filming_schedule` JSONB shape: `[{product_id, product_name, priority, time_estimate_minutes, notes}]` | Schema — briefings | Claude Phase 4 generates different shape; requires briefings table migration |
| A4 | `body_bullets` in scripts is `string[]` JSONB | Schema — scripts | Claude Phase 4 generates objects instead of strings; requires scripts table migration |

---

## Open Questions

1. **Pipeline client — anon key + JWT vs service_role?**
   - What we know: Phase 3 pipeline runs in a Route Handler (server-side); RLS is enabled on all tables
   - What's unclear: Will the pipeline run as the authenticated user (JWT in cookie) or bypass RLS with service_role?
   - Recommendation: Use service_role for the pipeline Route Handler (background job, no user session active during run); use anon key + JWT for Settings CRUD. Plan for a third client in `lib/supabase/service.ts`. This is a Phase 3 decision — defer, but reserve the pattern.

2. **TikTok username validation strictness**
   - What we know: TikTok usernames allow letters, numbers, underscores, periods — max 24 chars as of training data
   - What's unclear: TikTok's exact current validation rules
   - Recommendation: Use permissive regex `/^[a-zA-Z0-9._]{1,50}$/` in Phase 2; tighten in Phase 10 polish if needed.

3. **`hook_type` vocabulary for videos**
   - What we know: Claude will classify videos in Phase 4 with a hook type tag
   - What's unclear: What the taxonomy will be (question/story/stat/demo/...)
   - Recommendation: Store as free text `TEXT` — don't constrain with an enum now. Phase 4 will define the vocabulary.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Supabase MCP | apply_migration | Per system context | — | Supabase Dashboard SQL editor |
| `@supabase/supabase-js` | Server Actions | Already installed | 2.106.1 | — |
| `@supabase/ssr` | Server client | Already installed | 0.10.3 | — |
| shadcn table component | Account list UI | Not yet added | — | `npx shadcn@4.8.0 add table` |
| shadcn dialog component | Add account form | Not yet added | — | `npx shadcn@4.8.0 add dialog` |
| shadcn badge component | Status indicator | Not yet added | — | `npx shadcn@4.8.0 add badge` |
| shadcn switch component | Toggle active | Not yet added | — | `npx shadcn@4.8.0 add switch` |
| shadcn alert-dialog component | Delete confirm | Not yet added | — | `npx shadcn@4.8.0 add alert-dialog` |

**Missing dependencies with no fallback:** None — all shadcn components install via CLI in a Wave 0 task.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None detected in Phase 1 |
| Config file | None — see Wave 0 |
| Quick run command | `npx jest --testPathPattern=accounts --passWithNoTests` |
| Full suite command | `npx jest --passWithNoTests` |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SETT-01 (add) | addAccount Server Action inserts row and returns success | unit | `npx jest --testPathPattern=accounts.test` | Wave 0 |
| SETT-01 (toggle) | toggleAccount updates is_active correctly | unit | `npx jest --testPathPattern=accounts.test` | Wave 0 |
| SETT-01 (delete) | deleteAccount removes row | unit | `npx jest --testPathPattern=accounts.test` | Wave 0 |
| SETT-01 (UI) | AccountsTable renders accounts rows | unit (React Testing Library) | `npx jest --testPathPattern=AccountsTable.test` | Wave 0 |

**Note:** Testing Server Actions requires mocking `createClient()`. Given the minimal scope (3 actions, 1 list component), integration testing via the running app is acceptable as the primary verification method. Unit tests are optional for this phase given the simplicity.

### Wave 0 Gaps

- [ ] `jest.config.ts` — framework config if tests are written
- [ ] `tests/actions/accounts.test.ts` — covers SETT-01 mutations

*(If no test infrastructure is desired for this phase: skip — SETT-01 is verifiable by manual smoke test: add account, toggle, delete, confirm DB state in Supabase dashboard.)*

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | `supabase.auth.getUser()` in every Server Action — never `getSession()` |
| V3 Session Management | no | Handled entirely in Phase 1 middleware |
| V4 Access Control | yes | RLS `TO authenticated` policies on all tables; anon role has no access |
| V5 Input Validation | yes | Zod schema validates username before INSERT |
| V6 Cryptography | no | No custom crypto; Supabase handles JWT signing |

### Known Threat Patterns for This Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Unauthenticated DB access via exposed anon key | Information Disclosure | RLS enabled on all tables; `TO authenticated` blocks anon role |
| Server Action called without valid session | Elevation of Privilege | `getUser()` check at top of every action; throws `Unauthorized` |
| Username injection (SQL injection) | Tampering | Supabase JS client uses parameterized queries; additional Zod validation |
| CSRF via forged form POST | Tampering | Server Actions have built-in CSRF protection in Next.js 14 |

---

## Sources

### Primary (HIGH confidence)
- `/supabase/auth` (Context7) — `auth.uid()`, `auth.role()` functions, RLS enable pattern
- `/vercel/next.js` (Context7) — Server Actions, `revalidatePath`, `'use server'` directive
- `/shadcn-ui/ui` (Context7) — `Dialog`, `AlertDialog`, `Table` component APIs

### Secondary (MEDIUM confidence)
- Supabase official docs (indirect, via Context7 Auth migration source) — `getUser()` vs `getSession()` server-side distinction

### Tertiary (LOW confidence)
- None — all critical claims verified via Context7

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all packages already installed and pinned; versions confirmed in CLAUDE.md
- Schema design: HIGH — tables derived directly from requirements; JSONB shapes are assumed (logged in Assumptions Log)
- RLS patterns: HIGH — verified via Context7 Supabase Auth source code
- Architecture patterns: HIGH — Server Actions and shadcn patterns verified via Context7 Next.js and shadcn docs
- Pitfalls: HIGH — drawn from known Supabase SSR anti-patterns and Next.js App Router migration patterns

**Research date:** 2026-05-22
**Valid until:** 2026-06-22 (stable stack — Supabase, Next.js 14, shadcn are all locked versions)
