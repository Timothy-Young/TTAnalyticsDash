---
phase: 01-foundation
plan: "02"
subsystem: auth-ui
tags: [auth, login, sidebar, dashboard, dark-theme, supabase]
dependency_graph:
  requires: [01-01]
  provides: [login-page, dashboard-shell, sidebar, protected-route]
  affects: [all-future-dashboard-pages]
tech_stack:
  added: []
  patterns:
    - Supabase signInWithPassword in 'use client' component
    - Route groups (auth) and (dashboard) for layout isolation
    - Server Component sidebar with Next.js Link tags
    - router.push + router.refresh() post-login pattern
key_files:
  created:
    - src/app/(auth)/login/page.tsx
    - src/app/(dashboard)/layout.tsx
    - src/components/shared/Sidebar.tsx
    - src/app/(dashboard)/dashboard/page.tsx
  modified: []
decisions:
  - No active-state logic in Sidebar Phase 1 — all items render in muted style; Phase 10 adds usePathname()
  - Sidebar is a Server Component (no 'use client') — nav links are plain Next.js Link tags
  - Login error displays Supabase error.message directly (T-02-01: Supabase returns generic errors, no email enumeration)
metrics:
  duration_minutes: ~15
  completed_date: "2026-05-22"
  tasks_completed: 2
  tasks_total: 3
  files_created: 4
  files_modified: 0
---

# Phase 1 Plan 2: Login Page, Dashboard Shell, and Sidebar Summary

**One-liner:** Email/password login via Supabase signInWithPassword with dark editorial shell — sidebar, route groups, and protected /dashboard placeholder.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Login page — client component with Supabase signInWithPassword | 33a3e9a | src/app/(auth)/login/page.tsx |
| 2 | Dashboard route group, Sidebar component, protected placeholder page | c33a167 | src/app/(dashboard)/layout.tsx, src/components/shared/Sidebar.tsx, src/app/(dashboard)/dashboard/page.tsx |

## What Was Built

### Task 1: Login Page

`src/app/(auth)/login/page.tsx` — 'use client' component with:
- Email + password form with visible labels
- `handleLogin` calls `supabase.auth.signInWithPassword({ email, password })`
- On success: `router.push('/dashboard')` then `router.refresh()`
- On failure: displays `error.message` in `text-destructive` paragraph
- Dark theme: `bg-background` full-screen, shadcn Card centered, `font-display` heading
- Submit button shows "Signing in..." and is disabled during loading

### Task 2: Dashboard Shell

`src/components/shared/Sidebar.tsx` — Server Component with:
- Fixed `w-60 h-screen` aside with `bg-card border-r border-border`
- "TikTok Co-Pilot" logo in `font-display font-bold`
- 5 nav links with lucide-react icons: Home, Channel, Products, Research, Settings
- Labels in `font-sans text-sm`, hover states using `hover:bg-secondary`

`src/app/(dashboard)/layout.tsx` — Server Component layout wrapping Sidebar + scrollable main content.

`src/app/(dashboard)/dashboard/page.tsx` — Minimal placeholder: "Dashboard" heading in `font-display font-bold text-3xl`.

## Verification

- `npx tsc --noEmit` exits 0
- `npm run build` exits 0 — 7 static pages generated, /dashboard and /login included
- No 'use client' in layout.tsx or Sidebar.tsx (confirmed by grep)
- All 5 nav hrefs present: /dashboard, /channel, /products, /research, /settings

## Awaiting Human Verification (Task 3 Checkpoint)

Task 3 is a blocking `checkpoint:human-verify`. Visual and functional verification is required:

1. `npm run dev` — confirm no terminal errors
2. Incognito → `/dashboard` should redirect to `/login`
3. Login page: near-black background, centered card, Sora font heading, error message on bad credentials
4. Valid credentials → redirect to `/dashboard`, sidebar visible with 5 nav items
5. Refresh on `/dashboard` → stays authenticated

## Deviations from Plan

None — plan executed exactly as written.

## Threat Surface Scan

No new trust boundaries introduced beyond those in the plan's threat model. Login form already covered by T-02-01 and T-02-02. Dashboard server component covered by T-02-03 (middleware guard from Plan 01).

## Known Stubs

`src/app/(dashboard)/dashboard/page.tsx` — intentional placeholder. Per plan spec: "enough to confirm the route and theme work." Future phases will add real dashboard content.

## Self-Check

- [x] `src/app/(auth)/login/page.tsx` exists
- [x] `src/app/(dashboard)/layout.tsx` exists
- [x] `src/components/shared/Sidebar.tsx` exists
- [x] `src/app/(dashboard)/dashboard/page.tsx` exists
- [x] Commit 33a3e9a (Task 1) exists
- [x] Commit c33a167 (Task 2) exists
- [x] `npm run build` exits 0

## Self-Check: PASSED
