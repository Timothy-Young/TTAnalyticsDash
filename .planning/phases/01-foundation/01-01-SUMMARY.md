---
phase: 01-foundation
plan: "01"
subsystem: auth-scaffold
tags: [auth, next.js, supabase, tailwind, scaffold]
status: blocked-at-checkpoint
checkpoint_type: human-action
checkpoint_task: 1

dependency_graph:
  requires: []
  provides:
    - next-js-14-scaffold
    - supabase-ssr-client-pattern
    - middleware-auth-guard
    - tailwind-v3-pinned
  affects: []

tech_stack:
  added: []
  patterns: []

key_files:
  created: []
  modified: []

decisions:
  - "Plan execution stopped at Task 1 (checkpoint:human-action) — Supabase credentials must be supplied by the user before code tasks can run"

metrics:
  duration: "< 1 min"
  completed_date: "2026-05-22"
  tasks_completed: 0
  tasks_total: 3
---

# Phase 1 Plan 1: Next.js Scaffold + Supabase Auth Foundation Summary

**One-liner:** Execution blocked at credential gate — user must create Supabase project, copy URL + anon key into .env.local, and create the single user account before scaffolding can proceed.

---

## Status

**BLOCKED AT CHECKPOINT** — Task 1 is a `checkpoint:human-action` gate.

No code was written. This plan resumes after the user completes the Supabase setup steps below.

---

## Completed Tasks

None — plan blocked at Task 1 (first task).

---

## Current Task

**Task 1: Supabase project setup and credentials**

This task is a human-action gate. Claude cannot create a Supabase project or user account — these require the Supabase Dashboard UI.

### Steps Required

1. Go to https://supabase.com/dashboard
2. Create a new project named "tiktok-copilot" (or confirm an existing one is ready)
3. Navigate to Project → Settings → API
4. Copy the **Project URL** (starts with `https://...`) — this is `NEXT_PUBLIC_SUPABASE_URL`
5. Copy the **anon public** key under "Project API Keys" — this is `NEXT_PUBLIC_SUPABASE_ANON_KEY`
6. Navigate to Authentication → Users → Add user
7. Create a user with your email address and a strong password
8. Create a file at the project root: `.env.local`
9. Add both variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

### Resume Signal

Type **"supabase ready"** once `.env.local` is created with both variables and the user account exists in the Auth Dashboard.

---

## Pending Tasks (after checkpoint)

| Task | Name | Type | Description |
|------|------|------|-------------|
| 2 | Scaffold Next.js 14 + install pinned dependencies | auto/tdd | `create-next-app@14.2.35`, pin Tailwind `3.4.19`, install Supabase packages, shadcn/ui init, dark theme CSS variables |
| 3 | Supabase client files and middleware auth guard | auto/tdd | `src/lib/supabase/server.ts`, `src/lib/supabase/client.ts`, `src/middleware.ts`, update root layout with Sora + DM Sans |

---

## Deviations from Plan

None — plan executed exactly as written (stopped at first task which is by design a human-action gate).

---

## Threat Flags

None — no files created or modified in this execution.

---

## Self-Check: PASSED

- No committed files to verify (no tasks completed)
- SUMMARY.md created and committed as required by parallel execution protocol
