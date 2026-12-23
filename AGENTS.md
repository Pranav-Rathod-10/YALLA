# Yalla: guide for AI agents

Shared rules: [kadeep47/agents-workflow](https://github.com/kadeep47/agents-workflow) `AGENTS.md`
(private). This file adds what is specific to this repo and **wins on conflicts**.

## What this is

Yalla is a cab trip-sharing app: people heading the same way within a 15 or 30 minute window
share one cab and split the fare. Any city (Goa, Pune, Mumbai, Bengaluru, Dubai in the demo data).
Python backend (`services/api`), React web app (`apps/web`), Expo app (`apps/mobile`), generated
TS client (`packages/api-client`).

## Ownership and status (updated 2026-12-14)

- **Akash owns everything**: backend, web and mobile. Pranav (who built the web app until
  2026-12-13) is on a break; do not wait on him for reviews.
- The 15 backend gaps from Pranav's handoff are done (`docs/handoff/backend-gaps.md`).
- Open work lives in `docs/tracker/features.csv` (status `in_review` / `in_progress`).
- Repo stays at `Pranav-Rathod-10/YALLA`; Akash has write (not admin) access.

## Product rules that came from the owner

- **Zero-rupee infrastructure.** Only free tiers: Supabase (Postgres + PostGIS), Render free
  (API), Upstash (Redis), Vercel (web), EAS free builds (APK), Clerk free (auth), Photon /
  OpenStreetMap (addresses). Never sign up for, enable or choose anything paid; ask first.
- Keep it close to BlaBlaCar where it fits: radius search at both ends, instant joining,
  messaging between riders and hosts.
- Trip Board chat: posting closes **48 hours** after the departure window ends, then read-only.

## Keep web and phone the same

- One design and one set of flows for `apps/web` and `apps/mobile`: 4 tabs (Home, Trips, Requests,
  Social), profile from the avatar, alerts from the bell. Change a screen in both, in the same PR.
- Colours, drawings, labels, date words, form rules and alert links live in `packages/shared`.
  Import them; never copy them into an app.
- Both apps call the API only through `packages/api-client`, so a changed endpoint fails the type
  check in both.

## Read first

`CLAUDE.md` (commands, sources of truth), `docs/architecture/application.md`,
`docs/architecture/dataflow.md`, `docs/runbook.md`.

## Git and PRs (this repo's conventions)

- Branch: `<type>/<YYYY-MM-DD>_dev_<slug>` (repo convention; differs from the shared rule book's
  `<type>/<date>_<base>/<desc>` on purpose). Base is `dev`; `main` only gets release PRs.
- **Small PRs, one thing each**, merged into `dev` with a **merge commit**; delete the branch
  after merging (`gh pr merge N --merge --delete-branch`).
- Stack dependent branches on each other and merge in order. `CHANGELOG.md` and
  `docs/tracker/features.csv` are append-only and conflict between parallel PRs; locally set
  `.git/info/attributes` to `merge=union` for both.
- Commits as **Kumar Akashdeep**, Conventional Commits (allowed types: feat, fix, docs, chore,
  refactor, test, ci, perf, build, revert). **No `Co-Authored-By` trailers.**
- Every PR body ends with a **Prompt** section (the owner's words) and `Tool: Claude Code`.
- Update `CHANGELOG.md` (Unreleased) and add a tracker row in the same PR.
- CI must be green before merging: pre-commit, api, client contract, web, mobile.

## Testing

- Test first: write the failing test, watch it fail, then fix. Backend tests hit a real PostGIS
  database (see `docs/runbook.md`); fake only external services at their boundary
  (maps provider, Clerk JWKS).
- After any schema change: `alembic upgrade head`, `alembic check`, `downgrade -1`, `upgrade`
  on a fresh database, and `pnpm gen:api`, then `pnpm --filter @yalla/web typecheck`.
- UI checks: Playwright (the `webapp-testing` skill or `apps/web/e2e`), screenshots in the PR.

## Default stack status

| Service         | Status                                        |
| --------------- | --------------------------------------------- |
| Upstash (Redis) | planned for hosting (local Redis in dev)      |
| Trigger.dev     | not needed yet (arq worker drains the outbox) |
| PostHog         | not set up                                    |
| Sentry          | not set up                                    |
| Resend          | not set up                                    |

## Secrets

Only in `.env` files (git-ignored) or the host's dashboard; `.env.example` lists names. Never
paste secret keys into chat or commits. Public values (Clerk publishable key, issuer URL) are
fine in env examples.
