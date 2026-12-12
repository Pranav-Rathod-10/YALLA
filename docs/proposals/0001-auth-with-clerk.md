# 0001. Login and sign-up with Clerk

- Proposed by: Pranav
- Date: 2026-12-12
- Tracker: YAL-037
- Status: draft

## Problem
Spec section 13.1 lists login, signup, onboarding and ID verification as "not designed yet".
The backend has a custom phone OTP login with its own JWTs, but SMS delivery is not wired
and the OTP code is echoed back outside production. The web app needs a real sign-in
that supports phone, email and Google.

## Options considered
1. **Keep the custom phone OTP.** No new vendor. We would still have to buy SMS delivery,
   build rate limiting, abuse protection, email and Google sign-in, and session management.
2. **Clerk** (hosted sign-in, prebuilt React components, phone, email and Google, session
   tokens the API can verify via JWKS). A vendor dependency and a per-user cost at scale.
3. **Supabase Auth.** Cheaper, but the app would then depend on Supabase for auth as well as
   for data, and its React components are less complete.
4. **Auth0 or Firebase Auth.** Capable, heavier to integrate and style for a small team.

## Recommendation and why
Clerk. It removes the SMS, abuse and session work, ships accessible sign-in components we
can theme with our tokens, and gives the backend one standard thing to verify (a signed
session token). Sign-in methods for v1: **email and Google**. Phone (SMS code) is left
out for now: Clerk's SMS coverage for India is unconfirmed on a dev instance, and the
web build cannot test it. It can be switched on later in the Clerk dashboard with no code change.

Web app behaviour:
- Signed-out users land on `/sign-in`; `/sign-up` creates an account.
- After sign-in the splash hands over to Home, as in spec 7.1.
- Profile **Log out** signs out and returns to the splash, then `/sign-in` (spec section 5).
- Every API call carries the Clerk session token as `Authorization: Bearer <token>`.

Backend work (verify tokens, map Clerk ids to users, webhook) is Akash's and is written up in
`docs/handoff/backend-gaps.md` (GAP-01, GAP-02).

## Open questions
1. **Onboarding fields.** Females only trips (ADR 0007) and concert rides need the user's
   gender and home base. Ask for them right after first sign-in, or later when needed?
   Proposed: a short onboarding screen after first sign-in, both fields required.
2. **Gender verification.** Self-declared for now (`gender_verified` stays false). Needs an
   owner decision before Females only is enforced strictly.
3. **Phone required?** If a user signs up with Google or email, is a phone number needed
   (for trip contact)? Proposed: not required in v1.
4. **Account deletion and data export** screens are not designed (spec 13.11).

## Discussion log
<!-- date · person · comment -->
2026-12-13 · Pranav · v1 sign-in is email and Google only. Phone is deferred.
