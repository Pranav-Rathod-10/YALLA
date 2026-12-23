# 0008. Web app stack: Vite SPA, Tailwind, Clerk, Vercel

- Status: Proposed
- Proposed by: Pranav · Date: 2026-12-07

## Context
`apps/web` is being rebuilt as a mobile-first, responsive client for the full frontend spec
(`docs/spec/frontend-spec.md`). Every screen sits behind login, the API is a separate service,
and the repo and CI already use Vite and pnpm. Sign-in must support phone, email and Google.
The backend does not yet offer every endpoint the spec needs.

## Decision
- **App:** Vite + React + TypeScript (strict), a client-side SPA. No server-side rendering.
- **Routing and data:** React Router, TanStack Query, `@yalla/api-client` for existing endpoints.
- **UI:** Tailwind CSS with the spec section 4 tokens, Radix primitives, Vaul bottom sheets.
- **Auth:** Clerk (phone, email, Google). The web app sends the Clerk session token to the API.
  Verifying that token is a backend task, tracked in `docs/handoff/backend-gaps.md`.
- **Missing endpoints:** typed as "assumed" contracts and mocked with MSW until the backend
  ships them; every assumption is logged in `docs/handoff/backend-gaps.md`.
- **Hosting:** Vercel, root directory `apps/web`, SPA rewrites.
- **Desktop:** the mobile layout in a centred phone-width column.

## Consequences
- No SSR or SEO. Public marketing pages, if ever needed, would be a separate site.
- Auth moves from the custom phone OTP and JWT flow to Clerk; the backend must follow.
- Previews run on mocks until the backend accepts Clerk tokens.
- Full details and the commit plan: `docs/plans/web-app-plan.md`.
