# AGENTS.md — SquareShare engineering conventions

This file is read by AI coding agents (Copilot, Claude, etc.) before they touch the codebase. **Please re-read it at the start of every non-trivial task.** It captures decisions that aren't obvious from the code alone.

Repo layout: `frontend/` (Vite + React 19 + TS + Tailwind v4) and `backend/` (Express + Prisma + Supabase + Firebase Admin).

---

## 1. Mobile-first, app-ready by default

SquareShare is shipped today as a responsive web app but **must always be implementable as a native mobile app later** (Capacitor wrapper or React Native rewrite of the views). Every change must respect the rules below — even if the change "only" targets desktop.

### 1.1 Touch & input

- **Minimum touch target: 44×44 CSS px** for any interactive element (Apple HIG). Prefer `h-11 w-11` (44px) or larger. Buttons under that size are only acceptable inside hover-only desktop affordances that have a larger alternative on mobile.
- Use **`pointer` events** (`onPointer*`) instead of separate mouse + touch listeners. dnd-kit's `PointerSensor` already does this — don't add a `MouseSensor`.
- Never depend on **hover** to reveal essential actions. Hover affordances must have an on-tap equivalent (long-press, sheet, dedicated visible button).
- Inputs should default to `font-size: 16px` or larger to prevent iOS auto-zoom. The global CSS sets `text-size-adjust: 100%`; don't override per element.
- Don't add `:hover` styles without a matching `:active` / `:focus-visible` style — these are how mobile users see feedback.

### 1.2 Layout & viewport

- Use **`min-h-dvh`** / **`h-dvh`** (dynamic viewport units), not `min-h-screen` / `100vh` — iOS Safari's URL bar makes `vh` lie.
- Always design the **narrowest breakpoint (≈360px) first**, then add `sm:` / `md:` / `lg:` modifiers. Never start with desktop and try to retrofit.
- Respect iOS safe areas. The root CSS exposes `--safe-top`, `--safe-bottom`, `--safe-left`, `--safe-right`. Use `env(safe-area-inset-*)` or `pb-[env(safe-area-inset-bottom)]` for any element pinned to a screen edge. The bottom nav in `App.tsx` is the reference example.
- The mobile-only **bottom nav** (in `App.tsx`) is **56 px tall + safe-area-inset-bottom**. Any fixed footer / FAB / toast must clear that, or hide on mobile.
- The sidebar (`md:pl-[60px]`) is desktop-only. On mobile, the same nav lives at the bottom. Don't add a top app bar without coordinating these three layers.
- Prevent horizontal scroll. The global CSS sets `overflow-x: hidden` on `body` — don't reintroduce overflowing rows.

### 1.3 Grid system

The hero canvas is responsive via CSS custom properties:

| Width        | `--grid-columns` | `--grid-gap` |
|--------------|------------------|--------------|
| ≥ 768 px     | 12               | 12 px        |
| 481–767 px   | 6                | 6 px         |
| ≤ 480 px     | 4                | 4 px         |

If you add a new grid surface, **read these vars** the same way `GridCanvas` does — don't hardcode 12 columns.

### 1.4 Performance budgets (mobile)

- Time to interactive on a mid-tier Android over 4G should stay under **3 s**.
- **All artifact images go through [`transformImage()`](frontend/src/lib/image.ts)** with a `width` hint sized to the slot. Never render a raw artifact `imageUrl` in an `<img>`. Use `buildSrcSet()` for any image rendered at a fixed CSS width so 2× DPR phones get a sharper variant.
- All non-critical images get `loading="lazy"` and `decoding="async"`. The first paint on a public profile/collection page may set the *first* visible image to `eager`, but no more.
- Show a skeleton (pulsing `bg-muted` div) **per image**, not one centered spinner per page. The pattern lives in `ArtifactCard` and `CollectionGridPreview`.
- Avoid any blocking JS work in render. Big lists must be windowed when length is unbounded (we'll add that for the discovery feed).
- Don't add a CSS framework, animation library, or polyfill bundle without checking the gzipped size delta first.

### 1.5 Things that break in a Capacitor / RN wrapper

Avoid these unless there's a documented fallback for native:

- `window.location.assign("/something")` for in-app navigation — use React Router's `navigate()`. (`window.location.reload()` is fine.)
- Cookies for auth (we use Firebase ID tokens in memory — keep it that way).
- Native browser dialogs (`alert`, `confirm`, `prompt`). Use the in-app `useToast()` or a modal.
- `document.write`, `<iframe>` for first-party content, `target="_blank"` without `rel="noreferrer"`.
- File downloads via `<a download>` — won't work on iOS WebView. If we need exports later, route them through Share API.
- `localStorage` for security-sensitive state. UI prefs (like pinned collections) are fine.

When in doubt, ask: *"would this still work if the app ran inside a WebView on iOS?"*

---

## 2. SEO & link previews

`useDocumentMeta()` in [`frontend/src/lib/seo.ts`](frontend/src/lib/seo.ts) sets `<title>` and Open Graph / Twitter tags on the fly. Use it on **every page-level component** (anything routed to by `App.tsx`). For private pages a generic title is fine; for shareable pages (`/:username`, `/:username/:collection`) supply `title`, `description`, and an `image`.

Limitation: this is client-side only. iMessage / Slack / Discord run JS reasonably well; Facebook does not. Once we want bulletproof previews we either:

1. add a tiny SSR/Edge function that serves prerendered HTML to crawlers (UA-sniff for `bot`/`slurp`/`facebookexternalhit`), **or**
2. migrate the public routes to a server-rendered framework.

Track this when prioritizing growth.

---

## 3. Error handling

- The top-level `ErrorBoundary` in [`main.tsx`](frontend/src/main.tsx) catches everything. **Don't remove it.** Wrap individual heavy sections (the grid, public pages) in additional boundaries when introducing risky code.
- Unknown routes / missing resources render [`NotFoundPage`](frontend/src/pages/NotFoundPage.tsx). Don't ship inline "thing not found" boxes — use the page.
- API errors should bubble up through TanStack Query's `isError` / `error`, not be swallowed with `.catch(() => {})`. The one exception is silent background refetches.

---

## 4. Image transforms — Supabase

`transformImage()` is **off by default** and only activates when `VITE_ENABLE_IMAGE_TRANSFORMS=true`. Reason: Supabase's render-image endpoint is gated on the Pro tier on some plans, and we don't want to break the free deploy.

When the user upgrades and flips the flag:

1. Verify the bucket policy allows public reads on `/storage/v1/render/image/public/...`.
2. The helper snaps widths to a CDN-cache-friendly ladder. Don't pass arbitrary pixel widths.
3. `quality: 75` and `resize: cover` are reasonable defaults — only override with a specific reason.

---

## 5. General code style

- **Don't over-engineer.** Only ship what's asked. No speculative abstractions, no commented-out code, no docstrings on code you didn't change.
- Keep new files small and focused. New shared utilities go under `frontend/src/lib/` or `frontend/src/components/`.
- Prefer editing an existing file over creating a new one.
- Tailwind classes only — no inline styles unless dynamic (transforms, grid template values).
- Use `cn()` from `@/lib/utils` to compose classNames. Don't string-concatenate them.
- Components use **named exports**, not defaults (except `App.tsx`).
- No new runtime dependencies without checking bundle impact and asking first.

---

## 6. Tasks that always go together

When you add a new **public page** (something shareable by URL), do all of these in the same PR:

- [ ] Call `useDocumentMeta()` with sensible title/description/image
- [ ] Route to `<NotFoundPage />` on missing data, not an inline error
- [ ] Test the layout at 360 px wide
- [ ] Verify all interactive elements are ≥ 44 px tall on mobile
- [ ] Run images through `transformImage()` with the slot width

When you add a new **image surface**, do all of these:

- [ ] `transformImage(url, { width })` with a real slot width
- [ ] `buildSrcSet(url, width)` for the `srcSet` attr
- [ ] `loading="lazy" decoding="async"` (or `eager` only for the hero)
- [ ] A skeleton `<div className="absolute inset-0 animate-pulse bg-muted" />` shown until `onLoad`
- [ ] An `onError` fallback (icon + alt text), like `ArtifactCard`
