# 0009. Clerk for authentication

- Status: Accepted (Akash, 2026-12-14)
- Proposed by: Pranav · Date: 2026-12-12

## Context
The backend's phone OTP login (own JWTs, Redis codes, no SMS provider) is not enough for a
public app, and the product needs phone, email and Google sign-in. See proposal
`docs/proposals/0001-auth-with-clerk.md`.

## Decision
Use **Clerk** for sign-in and sessions. The web app uses `@clerk/react` and sends the Clerk
session token as a bearer token. The API verifies it against Clerk's JWKS and maps the
token's `sub` to a user row. This supersedes the OTP and JWT login for clients that use Clerk.

## Consequences
- A third-party dependency for auth, with its own pricing and outage risk.
- The backend must verify Clerk tokens, sync users (webhook) and eventually retire
  `/v1/auth/otp/*` and `/v1/auth/refresh` (GAP-01 in `docs/handoff/backend-gaps.md`).
- The secret key stays on the backend only; the web app holds the publishable key.
- Until the backend accepts Clerk tokens, the web app runs on mocks.
- Mobile (`apps/mobile`) keeps its OTP login until it is migrated separately.
