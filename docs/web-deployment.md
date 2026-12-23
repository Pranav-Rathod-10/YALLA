# Deploying the web app (`apps/web`) to Vercel

The web app is a static Vite build (single page app). Vercel serves `dist/` and rewrites every
path to `index.html`. `apps/web/vercel.json` already holds the install and build commands, the
SPA rewrite and a long cache for `/assets/*`.

## 1. Create the project
1. In Vercel choose **Add New → Project** and import this repository.
2. **Root Directory:** `apps/web`. Framework preset: Vite (detected).
3. Leave the install and build commands as they are; `vercel.json` runs them from the repo
   root so the pnpm workspace (`@yalla/api-client`) resolves.
4. Node 22 or newer, pnpm 10 (the repo pins it in `package.json`).

## 2. Environment variables
Set these in **Settings → Environment Variables**. Never commit values; `.env.local` and Vercel
are the only places they live. Names only here:

| Name | Where | What |
|---|---|---|
| `VITE_CLERK_PUBLISHABLE_KEY` | Preview and Production | Clerk **publishable** key. Use the Development instance key for Preview and the Production instance key for Production. |
| `VITE_API_MOCKING` | Preview and Production | `true` serves the API from in-browser mocks (today's default until the backend is ready). Set `false` once the backend is live. |
| `VITE_API_URL` | Preview and Production | Base URL of the Yalla API. Only used when `VITE_API_MOCKING=false`. |

`CLERK_SECRET_KEY` must **never** be added to this project: the web app only needs the
publishable key.

Vite bakes `VITE_*` values in at build time, so redeploy after changing any of them.

## 3. Clerk dashboard
- Add each Vercel domain (Production domain, and `*.vercel.app` previews if you want to sign in
  on them) to the instance's allowed origins.
- Paths used by the app: sign in `/sign-in`, sign up `/sign-up`, after sign in `/`, after sign
  out `/sign-in`.
- A Production Clerk instance needs a real domain and DNS records; the Development instance
  works on `localhost` and previews.

## 4. Going live with the real backend
1. Backend owner ships the endpoints in `docs/handoff/backend-gaps.md` and Clerk token
   verification (GAP-01).
2. Add the web origin to the backend setting `YALLA_CORS_ORIGINS`.
3. In Vercel set `VITE_API_URL` and `VITE_API_MOCKING=false`, then redeploy.
4. Run `pnpm gen:api`, switch the assumed calls in `src/lib/api/assumed/` to the generated
   client as each endpoint lands, and mark its gap **Done**.

While `VITE_API_MOCKING=true` the build also ships `mockServiceWorker.js`; the demo data is
fake and resets on reload.

### Shared links
`/t/{trip}` and `/e/{event}` have a public page with a title and picture, so links look right on
WhatsApp and Instagram. The API writes these pages. Set `YALLA_WEB_URL` on the API to the web
address, and add this **first** in `rewrites` in `apps/web/vercel.json`:

```json
{ "source": "/:kind(t|e)/:id", "destination": "https://<api address>/:kind/:id" }
```

Without the rewrite the links still work, but they open the app at sign-in with no preview.

## 5. Checks before a release
```bash
pnpm --filter @yalla/web typecheck
pnpm --filter @yalla/web lint
pnpm --filter @yalla/web test
pnpm --filter @yalla/web build
pnpm --filter @yalla/web e2e     # needs .env.local with the Clerk key; first run: pnpm exec playwright install chromium
```
The e2e signs in with Clerk's development test account (an email containing `+clerk_test` and
the public code `424242`), so it only works against a Development Clerk instance.

## 6. Rollback
Vercel keeps every deployment. **Deployments → pick the last good one → Promote to Production**.
