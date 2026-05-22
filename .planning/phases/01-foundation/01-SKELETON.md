# Walking Skeleton: TikTok Co-Pilot — Phase 1

**Phase:** 01-foundation
**Created:** 2026-05-21

---

## What the Skeleton Proves

1. Next.js 14.2.35 scaffolds, compiles, and runs with `npm run dev`
2. Supabase auth works end-to-end: login form → `signInWithPassword()` → session cookie → protected `/dashboard` route
3. Middleware intercepts unauthenticated requests to `/dashboard` and redirects to `/login`
4. The dark editorial theme renders correctly: `#0A0A0F` background, `#FF4D6D` coral accent, `#F0EDE8` off-white text
5. Persistent sidebar navigation appears on `/dashboard` and all future protected routes

---

## Architectural Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Framework | Next.js 14.2.35 (App Router) | Pinned per spec; stable RSC without v15 cache changes |
| CSS | Tailwind CSS 3.4.19 | Pinned; v4 breaks shadcn/ui CLI |
| Component library | shadcn/ui 4.8.0 (new-york style, zinc base) | Editorial aesthetic; dark-first |
| Auth | Supabase Auth via `@supabase/ssr` 0.10.3 | Cookie-based SSR auth; JWT refresh in middleware |
| Auth pattern | `getUser()` in middleware (NOT `getSession()`) | Security requirement; `getSession()` does not revalidate JWT |
| Fonts | Sora (display) + DM Sans (body) via `next/font/google` | Premium editorial + readable SaaS pairing |
| Directory layout | `src/` with App Router route groups | `(auth)` = no sidebar; `(dashboard)` = sidebar wrapper |
| Deployment | Vercel (Hobby initially) | Established per project constraints |

---

## Minimum File Set for Skeleton

```
TTAnalyticDash/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/
│   │   │       └── page.tsx              ← 'use client' login form
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx                ← Server Component — Sidebar wrapper
│   │   │   └── dashboard/
│   │   │       └── page.tsx              ← Protected placeholder page
│   │   ├── layout.tsx                    ← Root layout — fonts + dark class
│   │   └── globals.css                   ← Tailwind + shadcn CSS variable overrides
│   ├── components/
│   │   ├── ui/                           ← shadcn/ui generated (button, input, card, form, separator)
│   │   └── shared/
│   │       └── Sidebar.tsx               ← Persistent nav — Server Component
│   ├── lib/
│   │   └── supabase/
│   │       ├── server.ts                 ← createServerClient (RSC + Route Handlers)
│   │       └── client.ts                 ← createBrowserClient (Client Components)
│   └── middleware.ts                     ← Auth guard — src/ root
├── .env.local                            ← Supabase credentials (not committed)
├── .env.example                          ← Variable names without values (committed)
├── tailwind.config.ts                    ← Pinned Tailwind + custom tokens
├── next.config.ts                        ← Minimal Next.js config
└── package.json                          ← Pinned dependency versions
```

---

## Environment Variables (Skeleton Requires)

| Variable | Source | Used By |
|----------|--------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Settings → API | `lib/supabase/server.ts`, `lib/supabase/client.ts`, `middleware.ts` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API | Same as above |

---

## Skeleton Verification Checklist

| Check | Pass Condition |
|-------|----------------|
| `npm run dev` starts | No compile errors; localhost:3000 accessible |
| Visit `/dashboard` unauthenticated | Browser redirects to `/login` |
| Submit login form with valid credentials | Redirects to `/dashboard` |
| Refresh browser on `/dashboard` | Stays on `/dashboard` (session persists) |
| Background color | `#0A0A0F` (visually near-black with subtle blue) |
| Sidebar visible | Left sidebar renders on `/dashboard` |
| Coral accent | Buttons/active states show `#FF4D6D` |
| Font rendering | Display headers use Sora; body copy uses DM Sans |

---

## What Is NOT in the Skeleton

- Real navigation destinations (sidebar links go to placeholder `/dashboard`)
- Database tables (Phase 2)
- Any data fetching beyond auth
- Pipeline, briefing, charts, products, research (Phases 3-9)
- Mobile responsive layout (Phase 10)
- Skeleton loaders / empty states (Phase 10)
