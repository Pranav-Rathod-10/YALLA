# Web app plan (`apps/web`)

Status: **approved 2026-12-06** · Owner: Pranav · Backend owner: Akash

Rebuild `apps/web` from scratch as a **mobile-first, responsive** web app that implements
**everything** in `docs/spec/frontend-spec.md` + `docs/spec/prototype.html`, with **Clerk**
for sign-in, deployed on **Vercel**.

Scope is **frontend + Clerk only**. The backend (`services/api`), its hosting and its
database are Akash's. Where the API doesn't exist yet, we **assume** it, build against
mocks, and record the assumption in the backend handoff file (section 4).

Commit rules for this work are in `claude.context.md` (small, single-purpose Conventional Commits).

---

## 1. Decisions (2026-12-06)

| # | Decision |
|---|---|
| 1 | Desktop v1 is a **centred phone-width column**. No separate desktop design. |
| 2 | Login is **Clerk only**. No OTP, no dev login bridge, nothing from the old auth flow on the frontend. |
| 3 | Backend changes (including verifying Clerk tokens) are **Akash's**. We only document what we need. |
| 4 | Clerk sign-in methods: **phone (SMS code), email and Google**. |
| 5 | Build **every** screen in the updated spec. Missing API → assume the contract, mock it, keep going. |
| 6 | Backend hosting, database (Supabase) and storage (R2) are **out of our scope**. |

---

## 2. Tech stack

| Concern | Choice | Why |
|---|---|---|
| Build / dev server | **Vite** + **React 19** + **TypeScript (strict)** | Already in the repo and CI. The app sits behind login, so there's no SEO need and no reason for SSR. |
| Routing | **React Router v7** (declarative/library mode) | Mature, well documented, works with Clerk, supports lazy routes. |
| Server state | **TanStack Query** | Caching, loading and error states, invalidation after mutations. |
| API calls | **`@yalla/api-client`** (generated) for existing endpoints, **assumed contract** module for missing ones | Typed end to end. Assumed types are swapped for generated ones once the backend ships. |
| API mocking | **MSW** (Mock Service Worker) in dev, tests and Vercel previews | Lets the whole app run before the backend accepts Clerk tokens or has the missing endpoints. |
| Client state | **Zustand** (Post-a-Trip draft, sheet state) + **URL search params** (Trips filters) | Filters in the URL survive refresh, are shareable, and work with the back button. |
| Styling | **Tailwind CSS v4**, tokens from spec §4 in `@theme` | Mobile-first utilities. One token source satisfies the "one theme file" acceptance item. |
| Accessible primitives | **Radix UI** (Switch, Dialog, Popover, Tabs) | Keyboard and screen-reader support. We style them ourselves. |
| Bottom sheets | **Vaul** | Native-feeling drag-to-dismiss sheets. The spec is sheet-heavy. |
| Toasts | **Sonner** | Small, accessible, matches the spec's toast messages. |
| Forms | **React Hook Form** + **Zod** | Post a Trip and Edit Trip validation, mirroring the §12 rules. |
| Dates | **date-fns** + **date-fns-tz** | Backend stores instant + timezone (ADR 0006). |
| Icons | **lucide-react** | Same stroke style as the prototype. |
| Fonts | **Inter** + **Space Grotesk** via `@fontsource` (self-hosted) | No external font request, no layout shift. |
| Auth | **Clerk React SDK** (`@clerk/react`, formerly `@clerk/clerk-react`, use the name in Clerk's Vite quickstart) | Hosted sign-in with phone, email and Google; session tokens for the API. |
| Unit / component tests | **Vitest** + **Testing Library** (+ MSW) | Vite-native. |
| E2E | **Playwright** at a 375 px mobile viewport | Covers the acceptance checklist (spec §14). |
| Lint / format | **ESLint** (flat config) + **Prettier** (repo config) | Prettier is already in pre-commit. |
| Hosting | **Vercel** (root directory `apps/web`) | Static Vite build, preview deploy per branch. |

**Why not Next.js:** the backend is a separate service, every screen is behind login, and
the repo and CI are already Vite. Next.js would add a server layer for no user-facing gain.

Package versions: take the latest stable at install time. The lockfile pins them.

---

## 3. Responsive strategy

| Width | Layout |
|---|---|
| **< 768 px (phones, the main target)** | Exactly the spec: floating pill tab bar, bottom sheets, 18 px side padding, 44 px tap targets. |
| **≥ 768 px** | The same app in a **centred column (max ~480 px)** on a `surfaceGray` page. Sheets and the tab bar stay inside the column. |

Mobile details handled in the shell:
- `100dvh`, not `100vh`
- `env(safe-area-inset-*)` for the iOS notch and home bar
- `viewport-fit=cover`
- hover styles only under `@media (hover: hover)`
- `prefers-reduced-motion` respected (spec §9)
- inputs at 16 px or more so iOS doesn't zoom

---

## 4. Data layer and the backend handoff file

### 4.1 How API calls work

```
page → feature hook (features/x/api.ts) → TanStack Query → api client ─┬─ real API (when available)
                                                                       └─ MSW mock (VITE_API_MOCKING=true)
```

- **Existing endpoints** (in `packages/api-client/openapi.json`) use the generated client and types.
- **Missing endpoints** use `src/lib/api/assumed/`: hand-written types and calls, each marked
  `// ASSUMED: docs/handoff/backend-gaps.md#<id>`. MSW implements them.
- **Mocks are on by default** (`VITE_API_MOCKING=true`) in dev and on Vercel previews, because
  the backend can't verify Clerk tokens yet. Seed data is spec §11.
- When Akash ships an endpoint: `pnpm gen:api`, delete the assumed module, switch the hook to the
  generated client, tick it off in the handoff file (one `refactor(web)` commit per endpoint).

### 4.2 Backend handoff file: `docs/handoff/backend-gaps.md`

A living document for Akash, listing everything the frontend assumes but the backend doesn't
provide. Each entry has an ID (`GAP-01`…), the spec section, the endpoint/field we assumed
(method, path, request, response, error cases) and the screen that uses it.

- **Started** in phase 2 (with the API layer), seeded with the gaps known today (table below).
- **Grows** feature by feature: a commit that assumes a new endpoint adds its entry in the same commit.
- **Finalised and handed over** in phase 13, after development is done
  (`docs: finalize backend gaps handoff`), with a summary table and priority order.

Gaps known today:

| ID | Spec | Gap |
|---|---|---|
| GAP-01 | Auth | Verify **Clerk session tokens** (JWKS/RS256), map users by Clerk user id, Clerk webhook for user sync; retire `/v1/auth/otp/*` and `/v1/auth/refresh` |
| GAP-02 | §7.9, onboarding | Profile fields from Clerk (name, email, phone) plus our own: gender, home base |
| GAP-03 | §7.3 | `saved` flag on trips, and a "my saved trips" list |
| GAP-04 | §7.10, §15 | `mine`, `joined`, `done` flags on trips (or documented derivation rules) |
| GAP-05 | §7.13, §8.6 | `PATCH /trips/{id}` (edit) and `DELETE /trips/{id}` |
| GAP-06 | §7.11 | Per-trip requests, Travelling and Dropped-out lists, **Trip full** flag |
| GAP-07 | §7.14, §8.7 | Co-host: set/remove, permissions |
| GAP-08 | §7.12 | Trip Board messages: `GET/POST /trips/{id}/messages`, frozen when completed |
| GAP-09 | §7.10 | Mute / unmute trip notifications |
| GAP-10 | §7.9 | Profile stats: trips, buddies, rating, last trip |
| GAP-11 | §7.14 | Queries (Send Query) list for the host |
| GAP-12 | §8.8 | Invite link format / trip share URL |

---

## 5. Clerk plan (frontend only)

### 5.1 Before any code
Login is spec §13.1 ("not designed yet"), so the repo rules require:
1. `docs/proposals/0001-auth-with-clerk.md`: sign-in methods (phone, email, Google), what happens after sign-up, sign-out behaviour, onboarding fields (gender, home base) as an **open question for the owner**.
2. `docs/adr/0008-clerk-authentication.md`: Clerk replaces the custom OTP and JWT login.

### 5.2 Clerk dashboard setup (Pranav)
- Application **Yalla**. The **Development** instance is for localhost and Vercel previews. The **Production** instance needs a domain you own, so `*.vercel.app` previews keep the dev keys.
- Sign-in methods: **phone number (SMS code)**, **email**, **Google**.
- Allowed origins: `http://localhost:5173`, the Vercel preview domain, the production domain.
- Copy the publishable key into `apps/web/.env.local` (git-ignored) and Vercel env vars. The secret key is **never** used by the web app.

### 5.3 Frontend (`apps/web`)
- `<ClerkProvider publishableKey={VITE_CLERK_PUBLISHABLE_KEY}>` in `providers.tsx`.
- Routes `/sign-in/*` and `/sign-up/*` using Clerk's `<SignIn/>` and `<SignUp/>`, themed with `appearance` from our tokens (brand green, Inter / Space Grotesk, 14 px button radius).
- Splash (spec §7.1) shows while Clerk loads. Then signed out → `/sign-in`, signed in → Home.
- `RequireAuth` layout wraps every app route.
- **Token bridge:** a small component reads `getToken` from `useAuth()` and registers it with `lib/api/client.ts`, so every API call sends `Authorization: Bearer <Clerk session token>` (mocks ignore it; the real API will verify it, GAP-01).
- Header and Profile use Clerk's user (name, avatar) until `GET /me` returns Clerk-linked profiles.
- Profile **Log out** → `signOut()` → Splash → `/sign-in` (spec §5: "Log out: Splash, later Login").

### 5.4 Backend side
Not ours. Written up for Akash as **GAP-01** in the handoff file.

---

## 6. Vercel

- Root directory `apps/web`, framework preset Vite.
- Install command `pnpm install --frozen-lockfile` (run at the repo root by Vercel's monorepo support).
- Build command `pnpm --filter @yalla/web build`, output directory `dist`.
- `vercel.json`: rewrite all paths to `/index.html` (SPA); long cache for hashed assets.
- Env vars:

| Var | Preview | Production |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | dev key | prod key |
| `VITE_API_MOCKING` | `true` | `true` until the backend is live |
| `VITE_API_URL` | (unused while mocking) | backend URL when live |

---

## 7. File structure

```
apps/web/
├── index.html
├── vercel.json
├── vite.config.ts               # @ alias, test config
├── eslint.config.js
├── .env.example                 # VITE_CLERK_PUBLISHABLE_KEY, VITE_API_URL, VITE_API_MOCKING
├── public/
│   ├── mockServiceWorker.js     # generated by MSW
│   └── favicon, logo, manifest
└── src/
    ├── main.tsx                 # starts MSW when mocking, mounts <App/>
    ├── app/
    │   ├── App.tsx
    │   ├── providers.tsx        # Clerk, QueryClient, Toaster
    │   ├── router.tsx           # route table, lazy pages
    │   └── layouts/
    │       ├── PhoneFrame.tsx   # centred column on ≥768 px
    │       ├── TabLayout.tsx    # header + floating tab bar (Home, Trips, Requests, Social)
    │       ├── StackLayout.tsx  # back-arrow screens
    │       └── RequireAuth.tsx
    ├── styles/globals.css       # tailwind + @theme tokens (spec §4)
    ├── lib/
    │   ├── api/
    │   │   ├── client.ts        # generated client + Clerk token bridge
    │   │   ├── assumed/         # ASSUMED endpoints and types (see handoff file)
    │   │   ├── errors.ts        # RFC 7807 Problem → ApiError
    │   │   └── query-keys.ts
    │   ├── time.ts              # window text, minutes since midnight (spec 8.3)
    │   ├── env.ts               # typed, validated env vars
    │   └── cn.ts
    ├── components/
    │   ├── ui/                  # Button, Chip, Pill, StatusPill, Card, Avatar, AvatarStack,
    │   │                        # Switch, Stepper, SegmentedControl, Sheet, Menu, EmptyState, Skeleton
    │   └── layout/              # AppHeader, TabBar, BackHeader, FloatingAction
    ├── features/
    │   ├── auth/  home/  places/  trips/  post-trip/  requests/
    │   ├── manage/  social/  alerts/  profile/  trip-board/
    │   └── <feature>/ api.ts · pages/ · components/ · *.test.tsx
    ├── mocks/
    │   ├── browser.ts · server.ts
    │   ├── data/                # spec §11 sample data
    │   └── handlers/            # one file per feature
    └── test/                    # vitest setup, render helpers
```

---

## 8. Phases and commits

**Branching:** one branch and one PR per phase, stacked (each cut from the previous), merged
into `dev` in order with merge commits (`CONTRIBUTING.md`). Every phase ends with
`docs: update changelog and tracker for <phase>`.

**Definition of done for every phase:**
- build, lint and tests pass
- checked at 375 px and at desktop width (centred column)
- no hard-coded colours (tokens only)
- copy matches spec §10
- any new assumed endpoint is in the handoff file

### Phase 0: Planning and docs · `feat/2026-12-06_dev_web-rebuild` (current)
1. ✅ `refactor(web): remove old screens and start from a clean skeleton`
2. ✅ `docs(spec): update frontend spec and prototype to latest version`
3. ✅ `docs: add claude context notes and web app plan`
4. `docs(adr): record web stack decision`

### Phase 1: Tooling foundation · `build/…_dev_web-foundation`
1. `build(web): upgrade react, vite and typescript`
2. `chore(web): add path alias and stricter tsconfig`
3. `chore(web): add eslint flat config`
4. `build(web): add tailwind css`
5. `feat(web): add design tokens from spec section 4`
6. `feat(web): self-host inter and space grotesk fonts`
7. `chore(web): add typed env config and example`
8. `test(web): add vitest and testing library setup`
9. `ci(web): run lint and tests in web workflow`
10. `build(web): add vercel config with spa rewrites`

### Phase 2: App shell, API layer, mocks · `feat/…_dev_web-app-shell`
1. `feat(web): add router with lazy route table`
2. `feat(web): add query client and app providers`
3. `feat(web): add api client wrapper and problem errors`
4. `feat(web): add msw with spec sample data`
5. `docs: start backend gaps handoff`
6. `feat(web): add phone frame layout for wide screens`
7. `feat(web): add splash screen`
8. `feat(web): add shared app header`
9. `feat(web): add floating tab bar`
10. `feat(web): add tab and stack layouts`
11. `feat(web): add mobile viewport and safe-area handling`
12. `feat(web): add not found page`

### Phase 3: UI kit · `feat/…_dev_web-ui-kit` (one commit per component, each with a test)
`button` · `chip with clear` · `pill and status pill` · `card` · `avatar and avatar stack` ·
`switch` · `stepper` · `segmented control` · `sheet` · `popover menu` · `toast` ·
`empty state` · `skeleton` (e.g. `feat(web): add stepper component`)

### Phase 4: Clerk auth · `feat/…_dev_web-clerk-auth`
1. `docs(proposals): propose clerk for login and onboarding`
2. `docs(adr): adopt clerk for authentication`
3. `build(web): add clerk react sdk`
4. `feat(web): add clerk provider`
5. `feat(web): add sign-in and sign-up pages`
6. `feat(web): theme clerk components with design tokens`
7. `feat(web): guard app routes with require-auth layout`
8. `feat(web): send clerk session token with api calls`
9. `feat(web): show clerk user in header`
10. `docs: add clerk token verification to backend gaps`

### Phase 5: Home and places · `feat/…_dev_web-home-places`
1. `feat(web): add home shortcut cards`
2. `feat(web): add weekend getaways and picks blocks`
3. `feat(web): add place search hook`
4. `feat(web): add location sheet with suggestions`
5. `feat(web): add current location option to location sheet`

### Phase 6: Trips list and filters · `feat/…_dev_web-trips-list`
1. `feat(web): add trips query hook`
2. `feat(web): add trip card`
3. `feat(web): add trips page with list`
4. `feat(web): add date strip`
5. `feat(web): add filter chips synced to url`
6. `feat(web): add departure window sheet in filter mode`
7. `feat(web): add trips empty state`
8. `feat(web): save and unsave trips from heart`
9. `feat(web): add hosting label and trip full chip on own trips`
10. `feat(web): add post a trip floating button`

### Phase 7: Post a trip · `feat/…_dev_web-post-trip`
1. `feat(web): add post trip form schema`
2. `feat(web): add post trip page layout`
3. `feat(web): add date sheet`
4. `feat(web): add departure window sheet`
5. `feat(web): add seats stepper with live hint`
6. `feat(web): add joining, females only and share cost controls`
7. `feat(web): add post trip validation message`
8. `feat(web): create trip and return to trips`

### Phase 8: Trip details (three views) · `feat/…_dev_web-trip-details`
1. `feat(web): add trip details header and route card`
2. `feat(web): add trip details and travellers cards`
3. `feat(web): add request to join sheet with counter`
4. `feat(web): toggle request sent and cancel`
5. `feat(web): add accepted traveller view`
6. `feat(web): add host view with players and co-host rows`
7. `feat(web): add trip actions menu`
8. `feat(web): add trip full stamp`
9. `feat(web): add queries card for hosts`

### Phase 9: Requests · `feat/…_dev_web-requests`
1. `feat(web): add requests page with sent and received tabs`
2. `feat(web): accept and decline received requests`

### Phase 10: Host tools · `feat/…_dev_web-host-tools`
1. `feat(web): add manage screen with requests, travelling and dropped out tabs`
2. `feat(web): add trip full switch`
3. `feat(web): add edit trip page`
4. `feat(web): add delete trip confirmation`
5. `feat(web): add co-host sheet`
6. `feat(web): add invite sheet with copy link`

### Phase 11: Trip Board · `feat/…_dev_web-trip-board`
1. `feat(web): add trip board screen`
2. `feat(web): send messages on trip board`
3. `feat(web): freeze trip board for completed trips`

### Phase 12: Social, alerts, profile · `feat/…_dev_web-social-alerts-profile`
1. `feat(web): add big concerts list`
2. `feat(web): add concert ride sheet linking to trips filters`
3. `feat(web): add alerts page`
4. `feat(web): mark alerts read on open`
5. `feat(web): add profile page`
6. `feat(web): log out from profile with clerk`

### Phase 13: Quality, handoff, launch · `chore/…_dev_web-launch`
1. `feat(web): add loading skeletons and error states` (proposal first: spec §13.13)
2. `fix(web): accessibility pass on labels and focus order`
3. `test(web): add playwright mobile e2e for acceptance checklist`
4. `perf(web): split vendor chunks and preload fonts`
5. `chore(web): add web app manifest and icons`
6. `docs(web): document vercel deployment`
7. `docs: finalize backend gaps handoff` ← **hand this file to Akash**

Phases 5 to 12 can start once phase 3 is done; phase 4 can run alongside them.
