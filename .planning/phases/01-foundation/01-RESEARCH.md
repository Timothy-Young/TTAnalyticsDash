# Phase 1: Foundation - Research

**Researched:** 2026-05-21
**Domain:** Next.js 14 App Router scaffolding, Supabase SSR authentication, shadcn/ui dark theme, Google Fonts editorial typography
**Confidence:** HIGH

---

## Summary

Phase 1 is a Walking Skeleton: the thinnest end-to-end slice that proves the stack works together. The output is a running app where a single user can sign in, stay signed in across refreshes, be redirected to `/login` when unauthenticated, and see a persistent sidebar styled in the project's editorial dark theme with correct typography.

Three pieces of work run in parallel: (1) project scaffolding with exact pinned versions, (2) Supabase auth wiring using the `@supabase/ssr` cookie-based pattern with middleware session refresh, and (3) the visual shell — dark theme CSS variables in `globals.css`, `tailwind.config.ts` tokens, and Google Fonts via `next/font`. All three are prerequisites for every subsequent phase.

The single biggest risk in this phase is getting the Supabase client strategy wrong from the start. There are three distinct client types (server, browser, middleware), and mixing them up causes auth to silently break. The patterns are fully prescribed in the existing STACK.md research — this phase's job is implementing them correctly, not discovering them.

**Primary recommendation:** Scaffold with `create-next-app@14.2.35`, immediately pin Tailwind to `3.4.19`, implement all three Supabase client files before writing any pages, and wire middleware before adding any protected routes.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| AUTH-01 | User can log in with email and password via Supabase Auth | `supabase.auth.signInWithPassword()` in browser client component; Supabase project pre-seeded with user |
| AUTH-02 | User session persists across browser refresh | `@supabase/ssr` cookie-based session; middleware calls `getUser()` to refresh JWT on every request |
| AUTH-03 | All routes redirect to /login if unauthenticated (middleware) | `middleware.ts` uses `createServerClient` + `getUser()` + `NextResponse.redirect` for non-login routes |
| DSGN-01 | Dark editorial theme (#0A0A0F background, #FF4D6D coral accent, #F0EDE8 text) | shadcn/ui CSS variable overrides in `globals.css`; `tailwind.config.ts` custom color tokens |
| DSGN-02 | Persistent sidebar navigation across all pages | Next.js route group `(dashboard)/layout.tsx` wraps all protected pages with shared Sidebar component |
| DSGN-05 | Editorial typography with display font + clean body font pairing | `next/font/google` with two fonts; CSS variables applied to `<html>` in root layout |
</phase_requirements>

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| User login (form, submit) | Browser / Client | — | Requires `signInWithPassword()`, browser client only; controlled form needs `'use client'` |
| Session persistence | Middleware (Next.js) | Frontend Server (SSR) | Middleware refreshes JWT cookies on every request; SSR server client reads cookies to validate session |
| Route protection | Middleware (Next.js) | — | Middleware intercepts all requests before they reach RSC pages; redirect logic belongs here |
| App shell / sidebar layout | Frontend Server (SSR) | — | Layout component is a Server Component; sidebar is static HTML, no client interactivity needed |
| Dark theme tokens | CDN / Static | — | CSS variables in `globals.css` + `tailwind.config.ts`; applied at build time |
| Typography loading | Frontend Server (SSR) | — | `next/font` self-hosts fonts at build time; applied in root `layout.tsx` |

---

## Standard Stack

### Core (Phase 1 scope)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `next` | `14.2.35` | Framework — App Router, RSC, routing | Pinned per project spec; v14 = stable App Router without v15 cache breaking changes |
| `tailwindcss` | `3.4.19` | Utility-first CSS | Pinned; v4 breaks shadcn/ui CLI workflow |
| `@supabase/supabase-js` | `2.106.1` | Supabase DB + Auth client | Core client; required peer by `@supabase/ssr` |
| `@supabase/ssr` | `0.10.3` | Cookie-based SSR auth for Next.js | Official pattern for App Router; handles JWT refresh in middleware |
| `shadcn` (CLI) | `4.8.0` | Component scaffolding | Generates pre-styled, accessible components targeting Tailwind v3 |
| `typescript` | `5.x` | Type safety | Bundled with Next.js; no separate install |
| `postcss` | bundled | Tailwind build step | Required by Tailwind v3 |
| `autoprefixer` | bundled | CSS vendor prefixes | Required by Tailwind v3 |

[VERIFIED: npm registry, STACK.md, 2026-05-21]

### Supporting (Phase 1 scope)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `lucide-react` | `1.16.0` | Icons | Sidebar nav icons, any icon in app shell |
| `class-variance-authority` | `0.7.1` | Component variants | Required by shadcn/ui — install before shadcn init |
| `tailwind-merge` | `3.6.0` | Class conflict resolution | Required by `cn()` utility in shadcn/ui |
| `clsx` | latest | Conditional class composition | Paired with tailwind-merge; forms the `cn()` helper |

[VERIFIED: npm registry, STACK.md, 2026-05-21]

### shadcn/ui Configuration for This Phase

| Setting | Value | Reason |
|---------|-------|--------|
| Style | `new-york` | Tighter spacing, sharper borders — better for editorial pro-tool aesthetic |
| Base color | `zinc` | Dark neutral base; pairs with coral accent `#FF4D6D` without clashing |
| CSS variables | `yes` | Required — theme overrides live in `globals.css` CSS variables |
| TypeScript | `yes` | Project requires TypeScript throughout |
| Components to add in Phase 1 | `button`, `input`, `card`, `form`, `separator` | Login form + app shell structural components |

[VERIFIED: STACK.md, shadcn/ui docs pattern]

### Installation Sequence

```bash
# Step 1: Scaffold Next.js 14 (creates src/ structure, App Router, TypeScript, Tailwind, ESLint)
npx create-next-app@14.2.35 . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"

# Step 2: Pin Tailwind to v3 (create-next-app may pull v4 depending on npm cache)
npm install tailwindcss@3.4.19

# Step 3: Supabase auth stack
npm install @supabase/supabase-js@2.106.1 @supabase/ssr@0.10.3

# Step 4: shadcn/ui dependencies (must be present before shadcn init)
npm install lucide-react@1.16.0 class-variance-authority@0.7.1 tailwind-merge@3.6.0 clsx

# Step 5: shadcn/ui init (interactive — select new-york, zinc, CSS variables = yes)
npx shadcn@4.8.0 init

# Step 6: Add Phase 1 components
npx shadcn@4.8.0 add button input card form separator
```

---

## Architecture Patterns

### System Architecture Diagram (Phase 1 scope)

```
Browser Request
    │
    ▼
middleware.ts
    ├── createServerClient (reads request cookies)
    ├── supabase.auth.getUser()   ← refreshes JWT, writes updated cookie to response
    ├── user exists?  ─── YES → pass through to route
    └── user missing? ─── NO  → NextResponse.redirect('/login')
                                     │
              ┌──────────────────────┘
              │
    ┌─────────▼──────────────────────────────────────┐
    │  /login  (auth route group — no sidebar)        │
    │  app/(auth)/login/page.tsx                      │
    │  'use client'                                   │
    │  supabase.auth.signInWithPassword()             │
    │  → router.push('/dashboard') on success         │
    └────────────────────────────────────────────────┘
              │
    ┌─────────▼──────────────────────────────────────┐
    │  (dashboard) route group — all protected pages  │
    │  app/(dashboard)/layout.tsx                     │
    │  Server Component                               │
    │  └── <Sidebar />  ← shared nav component        │
    │      └── Page content slot (children)           │
    └────────────────────────────────────────────────┘
              │
    ┌─────────▼──────────────────────────────────────┐
    │  Supabase Auth (hosted)                         │
    │  - Stores single user (email/password)          │
    │  - JWT refresh via @supabase/ssr cookie handler │
    └────────────────────────────────────────────────┘
```

### Recommended Project Structure (Phase 1)

```
src/
├── app/
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx          ← 'use client' — login form
│   ├── (dashboard)/
│   │   ├── layout.tsx            ← Server Component — Sidebar wrapper
│   │   └── dashboard/
│   │       └── page.tsx          ← Placeholder page (proves protected routing works)
│   ├── layout.tsx                ← Root layout — fonts, html/body, theme class
│   └── globals.css               ← Tailwind base + CSS variable overrides for dark theme
├── components/
│   ├── ui/                       ← shadcn/ui generated components (do not edit)
│   └── shared/
│       └── Sidebar.tsx           ← Sidebar nav — Server Component
├── lib/
│   └── supabase/
│       ├── server.ts             ← createServerClient (SSR, cookies)
│       └── client.ts             ← createBrowserClient (Client Components)
├── middleware.ts                  ← Auth guard — root level (not inside src/app)
└── .env.local                    ← Supabase keys (never commit)
```

**Note:** `middleware.ts` must be placed at the root of the `src/` directory (i.e., `src/middleware.ts`) for App Router projects using `--src-dir`. It is NOT placed inside `src/app/`. [VERIFIED: Next.js middleware docs pattern]

### Pattern 1: Three Supabase Clients

**What:** Three distinct client instances, each for a different execution context.
**When to use:** Always — pick the right client for the context.

```typescript
// Source: @supabase/ssr official docs + STACK.md

// lib/supabase/server.ts — for Server Components, Route Handlers, Server Actions
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export function createClient() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll() },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options))
          } catch {
            // setAll may throw in Server Components (read-only context)
            // Middleware handles the actual cookie writes
          }
        },
      },
    }
  )
}

// lib/supabase/client.ts — for Client Components ('use client')
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

### Pattern 2: Middleware Auth Guard

**What:** Intercepts every request, refreshes the session JWT, redirects unauthenticated users.
**Critical:** Use `getUser()`, NOT `getSession()` — `getSession()` does not revalidate with the Auth server and is not safe for server-side auth checks.

```typescript
// Source: Supabase SSR official docs — supabase.com/docs/guides/auth/server-side/nextjs

// src/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options))
        },
      },
    }
  )

  // IMPORTANT: getUser() not getSession() — validates with Supabase Auth server
  const { data: { user } } = await supabase.auth.getUser()

  // Protect all routes except /login
  if (!user && !request.nextUrl.pathname.startsWith('/login')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  // Redirect authenticated users away from /login
  if (user && request.nextUrl.pathname.startsWith('/login')) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

### Pattern 3: Login Page (Client Component)

**What:** Email + password sign-in with router redirect on success.

```typescript
// Source: Supabase SSR auth pattern + ARCHITECTURE.md
// app/(auth)/login/page.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
      return
    }
    router.push('/dashboard')
    router.refresh()  // Ensures server components re-read the new session
  }

  return (
    <form onSubmit={handleLogin}>
      {/* form fields using shadcn/ui Input, Button, Card */}
    </form>
  )
}
```

**Important:** Call `router.refresh()` immediately after `router.push()` to force server components to re-render with the new session cookie. Without this, the dashboard page may load but the server client won't see the session yet. [CITED: supabase.com/docs/guides/auth/server-side/nextjs]

### Pattern 4: Dark Theme CSS Variables

**What:** Override shadcn/ui's default CSS variables to apply the editorial dark theme. The theme is always dark — no light/dark toggle needed.

```css
/* src/app/globals.css */
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Force dark editorial theme — no light mode */
    --background: 240 5% 4%;          /* #0A0A0F */
    --foreground: 30 25% 94%;         /* #F0EDE8 warm off-white */
    --card: 240 5% 7%;                /* Slightly lighter than bg */
    --card-foreground: 30 25% 94%;
    --popover: 240 5% 7%;
    --popover-foreground: 30 25% 94%;
    --primary: 347 100% 65%;          /* #FF4D6D coral accent */
    --primary-foreground: 240 5% 4%;
    --secondary: 240 4% 14%;
    --secondary-foreground: 30 25% 94%;
    --muted: 240 4% 14%;
    --muted-foreground: 240 5% 55%;
    --accent: 347 100% 65%;           /* Coral */
    --accent-foreground: 240 5% 4%;
    --destructive: 0 84% 60%;
    --destructive-foreground: 30 25% 94%;
    --border: 240 5% 14%;             /* rgba(255,255,255,0.06) approximation */
    --input: 240 5% 14%;
    --ring: 347 100% 65%;             /* Coral focus ring */
    --radius: 0.5rem;
  }
}

/* Ensure body uses dark theme baseline */
body {
  @apply bg-background text-foreground;
  font-feature-settings: "rlig" 1, "calt" 1;
}
```

**Note on HSL format:** shadcn/ui CSS variables use HSL values WITHOUT the `hsl()` wrapper — just the three numbers. This is intentional; Tailwind's `bg-[hsl(var(--background))]` pattern requires this format. [CITED: ui.shadcn.com/docs/theming]

### Pattern 5: Editorial Typography with next/font

**What:** Two Google Fonts loaded via `next/font/google` — a display font for headings and a clean body font for UI text. Loaded once in root layout, applied as CSS variables throughout.

**Font choice for this project:**
- Display font: **Sora** — geometric sans, premium editorial feel, excellent for analytics headers
- Body font: **DM Sans** — clean, legible at small sizes, common in modern SaaS dashboards

[ASSUMED: Font choices are recommendations. User may prefer Clash Display or another display font.]

```typescript
// Source: Next.js 14 docs — nextjs.org/docs/14/app/building-your-application/optimizing/fonts
// src/app/layout.tsx
import { Sora, DM_Sans } from 'next/font/google'

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sora.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  )
}
```

```typescript
// tailwind.config.ts — expose font CSS variables to Tailwind
import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-sora)', 'sans-serif'],
        sans: ['var(--font-dm-sans)', 'sans-serif'],
      },
      colors: {
        // Explicit color tokens alongside shadcn CSS variable tokens
        coral: '#FF4D6D',
        'off-white': '#F0EDE8',
        'bg-base': '#0A0A0F',
      },
    },
  },
  plugins: [],
}
export default config
```

**Why `display: 'swap'`:** Prevents invisible text during font load; shows system font first, then swaps when Sora/DM Sans loads. Standard for performance. [CITED: nextjs.org/docs/14/app/building-your-application/optimizing/fonts]

### Pattern 6: Route Group Layout for Sidebar

**What:** Next.js route groups (`(dashboard)`) share a layout without affecting URL paths.

```typescript
// src/app/(dashboard)/layout.tsx — Server Component
import { Sidebar } from '@/components/shared/Sidebar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
```

**URL result:** `app/(dashboard)/dashboard/page.tsx` → URL is `/dashboard`, not `/(dashboard)/dashboard`. The route group name is invisible to the URL. [CITED: Next.js App Router docs]

### Anti-Patterns to Avoid

- **Using `getSession()` in middleware:** `getSession()` does NOT re-validate the JWT with the Supabase server. It only reads the cookie. Use `getUser()` instead — it makes a network round-trip to validate the token and is the only safe option for server-side auth checks.
- **Using `createClient` from `@supabase/supabase-js` directly in server components:** This creates a stateless client with no cookie awareness. Auth will silently fail. Always use `createServerClient` from `@supabase/ssr` on the server.
- **Putting `middleware.ts` inside `app/`:** Middleware must be at the project root (or `src/` root). Inside `app/` it is ignored.
- **Forgetting `router.refresh()` after sign-in:** Without this, server components don't see the new session cookie and the app appears logged in on the client but not on the server.
- **Defining CSS variable values with `hsl()` wrapper:** shadcn/ui CSS variables use bare HSL numbers (`240 5% 4%` not `hsl(240, 5%, 4%)`). Adding the wrapper breaks the Tailwind class generation.
- **Installing Tailwind without pinning:** `create-next-app` may pull Tailwind v4 from npm cache. Always run `npm install tailwindcss@3.4.19` as a second step.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Auth session management | Custom JWT handling, cookie parsing | `@supabase/ssr` middleware pattern | JWT rotation, cookie security, PKCE flow — trivial to get wrong |
| Cookie-based server auth | Reading/writing auth cookies manually | `createServerClient` from `@supabase/ssr` | Must write to both request and response cookies in middleware — easy to miss |
| Protected route logic | HOC, context provider, per-page checks | `middleware.ts` with Supabase getUser() | Single enforcement point; per-page checks are redundant and miss SSR edge cases |
| Font loading | Manual `<link>` tags, custom font hosting | `next/font/google` | Self-hosts at build time, no FOUT, no external font request from browser, respects privacy |
| Component theming | Custom CSS-in-JS, hand-written component styles | shadcn/ui + CSS variables | Accessible, Tailwind-native, consistent spacing and radii |
| Icon set | SVG file imports, third-party icon CDN | `lucide-react` | Tree-shakeable, consistent style, same library shadcn/ui uses internally |

---

## Common Pitfalls

### Pitfall 1: Tailwind v4 Pulled Silently by `create-next-app`

**What goes wrong:** `create-next-app` resolves `tailwindcss` to latest (v4) from npm. shadcn CLI init fails or produces broken output because it expects v3 config format (`tailwind.config.js` + `@layer` directives, not CSS-first `@theme`).

**Why it happens:** npm's peer dependency resolution pulls latest if no version constraint is specified.

**How to avoid:** Immediately after `create-next-app`, run `npm install tailwindcss@3.4.19` to override. Verify with `npm list tailwindcss` before running `npx shadcn init`.

**Warning signs:** `tailwind.config.ts` is absent or has `@theme` directives. `globals.css` uses `@import "tailwindcss"` instead of `@tailwind base/components/utilities` directives.

### Pitfall 2: Middleware Doesn't Cover API Routes

**What goes wrong:** The `config.matcher` pattern in `middleware.ts` is too narrow. API routes (`/api/*`) are not matched, so a user who guesses an API URL can call it without a session.

**Why it happens:** The default `matcher` in many examples only covers page routes.

**How to avoid:** Use the broad matcher pattern from Pattern 2 above, which excludes only static assets, not API routes. For Phase 1 there are no API routes yet, but the pattern must be correct before they are added.

**Warning signs:** `fetch('/api/some-route')` from an incognito window returns data instead of 401.

### Pitfall 3: `cookies()` from `next/headers` Throws in Server Components

**What goes wrong:** In `lib/supabase/server.ts`, calling `cookieStore.set()` inside the `setAll` handler throws when called from a Server Component (RSC) because RSC rendering is read-only for cookies — only middleware and Route Handlers can write cookies.

**Why it happens:** `@supabase/ssr`'s `createServerClient` calls `setAll` when it detects a token needs refreshing. In a Server Component context, this write attempt fails.

**How to avoid:** Wrap the `setAll` implementation in a try/catch (shown in Pattern 1 above). The write will fail silently in RSC, but that's correct — the middleware is responsible for the write, and the RSC just needs to read the session state.

**Warning signs:** Console errors about "cannot set cookies during rendering" in dev mode.

### Pitfall 4: Login Page Without `router.refresh()`

**What goes wrong:** After `signInWithPassword()` succeeds, `router.push('/dashboard')` navigates to the dashboard. But the dashboard is a Server Component that was server-rendered before the login — it still has the old (empty) session state. The page appears blank or redirects back to login.

**Why it happens:** Next.js App Router caches Server Component renders. `router.push()` alone doesn't invalidate the server cache.

**How to avoid:** Always call `router.refresh()` immediately after `router.push('/dashboard')` in the login handler.

**Warning signs:** Successful login visually navigates to `/dashboard` but immediately bounces back to `/login`.

### Pitfall 5: shadcn/ui CSS Variables Wrong Format

**What goes wrong:** Defining `--background: hsl(240, 5%, 4%)` instead of `--background: 240 5% 4%` in `globals.css`. Tailwind generates `bg-background` as `background-color: hsl(hsl(240, 5%, 4%))` — a nested invalid CSS value. Colors render wrong or not at all.

**Why it happens:** shadcn/ui's CSS variable system omits the `hsl()` wrapper by design, relying on Tailwind's `bg-[hsl(var(--background))]` pattern to add it.

**How to avoid:** Follow Pattern 4 exactly — bare HSL numbers without any wrapper.

**Warning signs:** Background appears white or transparent despite CSS variable being set.

---

## Code Examples

### Verified Pattern: Supabase signInWithPassword

```typescript
// Source: Supabase Auth docs — supabase.com/docs/guides/auth/server-side/nextjs
// Called from 'use client' component
const supabase = createClient()  // from lib/supabase/client.ts
const { error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password'
})
if (error) {
  // Show error.message to user
}
// On success:
router.push('/dashboard')
router.refresh()
```

### Verified Pattern: Middleware Matcher (Static Asset Exclusion)

```typescript
// Source: Next.js middleware docs pattern
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

### Verified Pattern: Route Group with Shared Layout

```
app/
├── (auth)/
│   └── login/page.tsx        ← No sidebar; standalone layout
├── (dashboard)/
│   ├── layout.tsx             ← Sidebar wrapper for all dashboard pages
│   └── dashboard/page.tsx    ← URL: /dashboard
```

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Next.js, npm | Verify before start | — | — |
| npm | Package installation | Verify before start | — | — |
| Supabase project | Auth, DB | Must be created manually | — | Cannot mock in Phase 1 |
| Google Fonts (build-time) | next/font | Requires internet at build | — | Use `next/font/local` with downloaded fonts |

**Note:** Supabase project must be created in the Supabase Dashboard before development begins. Obtain `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` and add to `.env.local`. The single user account must be created manually via Supabase Auth Dashboard (no sign-up route exists in this app).

**Missing dependencies with no fallback:**
- Supabase project credentials — AUTH-01/02/03 cannot be implemented without them. Plan must include a "create Supabase project" task as Wave 0.

---

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None detected (greenfield project) — Wave 0 must install |
| Config file | None — Wave 0 creates `jest.config.ts` or uses Next.js built-in |
| Quick run command | `npm test -- --testPathPattern=auth` |
| Full suite command | `npm test` |

**Recommendation:** For Phase 1 (auth + UI shell), tests are primarily smoke/integration. The most valuable tests are:
1. Middleware redirect behavior (can be unit-tested with mocked request)
2. Login form renders without crashing (React Testing Library smoke test)
3. Sidebar renders with correct CSS class tokens (visual regression if needed)

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | Login form submits credentials and navigates on success | Integration (RTL) | `npm test -- --testPathPattern=login` | Wave 0 |
| AUTH-02 | Session cookie persists across simulated refresh | Unit (middleware mock) | `npm test -- --testPathPattern=middleware` | Wave 0 |
| AUTH-03 | Unauthenticated request to /dashboard redirects to /login | Unit (middleware mock) | `npm test -- --testPathPattern=middleware` | Wave 0 |
| DSGN-01 | Background and accent colors applied via CSS variables | Visual smoke | Manual browser check (no automated equivalent) | Manual only |
| DSGN-02 | Sidebar present in dashboard layout | Smoke (RTL render) | `npm test -- --testPathPattern=sidebar` | Wave 0 |
| DSGN-05 | Font CSS variables applied to `<html>` element | Smoke (RTL render) | `npm test -- --testPathPattern=layout` | Wave 0 |

### Wave 0 Gaps

- [ ] `src/__tests__/middleware.test.ts` — covers AUTH-02, AUTH-03
- [ ] `src/__tests__/login.test.tsx` — covers AUTH-01
- [ ] `src/__tests__/sidebar.test.tsx` — covers DSGN-02
- [ ] `src/__tests__/layout.test.tsx` — covers DSGN-05
- [ ] Testing framework install: `npm install --save-dev jest @testing-library/react @testing-library/jest-dom jest-environment-jsdom @types/jest ts-jest`

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Supabase Auth — email/password with bcrypt hashing, server-side only |
| V3 Session Management | yes | `@supabase/ssr` HTTP-only cookies; `getUser()` validates JWT on every request |
| V4 Access Control | yes | Middleware enforces auth on all routes; no per-role authorization needed (single user) |
| V5 Input Validation | yes | Email + password inputs; Supabase Auth validates on server; add client-side format hints |
| V6 Cryptography | no | No custom crypto — Supabase handles all crypto for auth |

### Known Threat Patterns for This Stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Session fixation / stolen JWT | Spoofing | HTTP-only cookies via `@supabase/ssr`; JWTs not accessible from JS |
| Unauthenticated route access | Elevation of Privilege | `middleware.ts` with `getUser()` — covers all routes before page render |
| CSRF (state-changing actions) | Tampering | Supabase Auth uses PKCE; no custom session endpoints in Phase 1 |
| Exposed API keys in bundle | Information Disclosure | Only `NEXT_PUBLIC_*` vars go to browser; Supabase anon key is safe (RLS enforces access) |
| Brute-force login | DoS | Supabase Auth has built-in rate limiting on `signInWithPassword()` |

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@supabase/auth-helpers-nextjs` | `@supabase/ssr` | 2023 — auth-helpers deprecated | `@supabase/auth-helpers-nextjs` is unmaintained; all new projects use `@supabase/ssr` |
| `getSession()` in middleware | `getUser()` in middleware | 2024 — security guidance update | `getSession()` doesn't revalidate JWT; `getUser()` is the only safe server-side check |
| `next/font` CDN imports | `next/font/google` self-hosted | Next.js 13.2+ | Fonts load at build time, zero runtime latency, privacy-compliant |
| Manual `tailwind.config.js` dark mode class | shadcn/ui CSS variables + forced dark | — | Always-dark apps don't need the `darkMode: 'class'` toggle; CSS variables handle it |

**Deprecated/outdated:**
- `@supabase/auth-helpers-nextjs`: Replaced by `@supabase/ssr`. Do not install.
- `supabase.auth.getSession()` in server-side code: Replaced by `supabase.auth.getUser()`.
- `createClientComponentClient` / `createServerComponentClient`: Old helper exports, replaced by `createBrowserClient` / `createServerClient` from `@supabase/ssr`.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Display font recommendation: Sora + DM Sans pairing | Standard Stack, Pattern 5 | User may prefer a different display font (e.g., Clash Display, Space Grotesk). Font swap is trivial — change the import, update `tailwind.config.ts`. No architecture impact. |
| A2 | Supabase project does not yet exist and must be created | Environment Availability | If a Supabase project already exists with credentials in `.env.local`, Wave 0 can skip the "create Supabase project" task |

---

## Open Questions

1. **Supabase project status**
   - What we know: No `.env.local` exists in the project root
   - What's unclear: Does the user already have a Supabase project for this app, or does one need to be created from scratch?
   - Recommendation: Plan should include a Wave 0 task to confirm Supabase project exists and that `.env.local` is populated before any auth code is written

2. **Font preference**
   - What we know: Spec says "display font + clean body font pairing"; Sora + DM Sans is the recommendation
   - What's unclear: User may have a specific font in mind from their design vision
   - Recommendation: Plan can proceed with Sora + DM Sans; planner should note it as a soft decision the user can swap with a single import change

---

## Project Constraints (from CLAUDE.md)

These directives from `CLAUDE.md` are binding on all implementation decisions:

| Directive | Applies To |
|-----------|------------|
| Tech Stack: Next.js 14 (App Router), Tailwind CSS, shadcn/ui, Supabase, Vercel | All phases |
| AI Budget: One Claude API call per night (not Phase 1, but must not be violated in future) | Phases 3-4 |
| Auth: Supabase Auth, single user email/password | Phase 1 |
| No Mock Data: Empty states with helpful instructions instead | All phases |
| Do not make direct repo edits outside a GSD workflow | Workflow enforcement |
| `next` pinned to `14.2.35` | Phase 1 scaffolding |
| `tailwindcss` pinned to `3.4.19` | Phase 1 scaffolding |
| shadcn/ui `new-york` style, `zinc` base color | Phase 1 init |
| Three Supabase clients: server (RSC), browser (client), service_role (pipeline) | Phase 1 implementation |

---

## Sources

### Primary (HIGH confidence)
- `STACK.md` (project research, 2026-05-21) — all package versions verified against npm registry
- `ARCHITECTURE.md` (project research, 2026-05-21) — file structure, auth flow, route group pattern
- `PITFALLS.md` (project research, 2026-05-21) — Supabase RLS, Next.js cache, shadcn hydration pitfalls
- [Supabase SSR Next.js Auth Docs](https://supabase.com/docs/guides/auth/server-side/nextjs) — middleware pattern, `getUser()` vs `getSession()` security guidance
- [Next.js Font Optimization Docs](https://nextjs.org/docs/14/app/building-your-application/optimizing/fonts) — `next/font/google` pattern, CSS variable approach

### Secondary (MEDIUM confidence)
- [shadcn/ui Theming Docs](https://ui.shadcn.com/docs/theming) — CSS variable structure, HSL format requirement
- WebSearch results cross-referencing `@supabase/ssr` middleware pattern with community examples (November 2025 results)

### Tertiary (LOW confidence)
- None — all critical claims for Phase 1 are verified or cited

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified against npm registry in STACK.md (2026-05-21)
- Architecture: HIGH — Next.js App Router route groups and Supabase SSR middleware are stable, well-documented patterns
- Pitfalls: HIGH — Supabase getUser vs getSession security guidance is from official docs; Tailwind pinning is from direct npm registry observation

**Research date:** 2026-05-21
**Valid until:** 2026-06-20 (stable libraries; Supabase SSR and Next.js 14 patterns are not fast-moving)
