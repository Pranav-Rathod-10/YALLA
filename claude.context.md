# Claude context for this workspace

Working notes for AI agents on this repo. Read together with `CLAUDE.md`.

## How we commit (from Pranav)

> Now, I want the development to be well planned and commits should be very meaningful and
> in a way that it looks structured.
> I don't want to club many things in one commit and then push.
> We aim to push small commits with a commit message, so that we understand which feature
> got added in this commit, and in case of fixing also.

In practice:

- One commit = one logical change (one component, one route, one config, one fix).
  Never bundle unrelated changes.
- Conventional Commits with a scope, e.g. `feat(web): add trip card component`,
  `fix(web): clamp seats stepper at 3`, `chore(web): add tailwind`.
- The subject says *what feature or fix* landed, so `git log --oneline` reads like a changelog.
- Fixes get their own `fix(...)` commit; don't fold them into an unrelated feature commit.
- Plan first, then build. The plan lives in `docs/plans/web-app-plan.md`.
- For each commit, create a test file and run it. If it fails, fix the issue before moving on.
  (UI-less commits such as config or docs are verified with build, lint and typecheck instead.)
- When input is needed, ask the user a question and list all the good options with their
  trade-offs. Pranav wants to follow the plan and make informed decisions.

## Secrets

- Never read, write, echo or store secret values (API keys, tokens) in any file I create,
  in chat, in memory or in commits. Pranav puts them in `apps/web/.env.local` (git-ignored)
  and in the Vercel dashboard himself.
- `CLERK_SECRET_KEY` never goes in the web app. It belongs to the backend (Akash).
- The web app uses Vite, so the public key is `VITE_CLERK_PUBLISHABLE_KEY`.

## Current focus

- Rebuilding `apps/web` from scratch on branch `feat/2026-12-06_dev_web-rebuild`.
- Mobile-responsive web app (mobile first), deployed on Vercel.
- Source of truth: `docs/spec/frontend-spec.md` + `docs/spec/prototype.html`
  (latest version, keeps the Yalla name per YAL-001).
- Scope is frontend + Clerk only. Backend is Akash's. Missing API → assume it, mock it (MSW),
  and record it in `docs/handoff/backend-gaps.md` (handed to Akash when development is done).
- Desktop = centred phone-width column. Login = Clerk only (phone, email, Google).
