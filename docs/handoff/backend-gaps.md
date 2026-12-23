# Backend gaps (handoff to Akash)

Everything the web app (`apps/web`) assumes but the backend does not provide yet.
The frontend is built against **mocks** (MSW, `apps/web/src/mocks`) shaped like these assumed
contracts. When an endpoint ships: run `pnpm gen:api`, the web team swaps the mock for the
generated client, and the entry is marked **Done** below.

Status: **final handoff, 2026-12-13**. **Backend done 2026-12-14** (Akash): every gap below has shipped and the web app calls the generated client; `src/lib/api/assumed/` is gone. The web app is complete against these contracts (plan:
`docs/plans/web-app-plan.md`, phase 13). Ask Pranav if any shape below is a problem; the mocks
in `apps/web/src/mocks/handlers/` are the executable version of this file.

Conventions: paths are under `/v1`, JSON bodies use snake_case like the existing API, errors
are RFC 7807 `problem+json` with a `code`.

| ID | Priority | Spec | Gap | Status |
|---|---|---|---|---|
| GAP-01 | P0 | Auth | Verify Clerk session tokens, map users to Clerk ids | Done (YAL-057) |
| GAP-02 | P0 | §7.9, onboarding | Profile fields owned by us vs by Clerk | Done (YAL-055) |
| GAP-03 | P1 | §7.3 | `saved` flag on trips and "my saved trips" | Done (YAL-049) |
| GAP-04 | P1 | §7.10, §15 | `mine`, `joined`, `done` flags on trips | Done (YAL-049) |
| GAP-05 | P1 | §7.13, §8.6 | Edit and delete trip | Done (YAL-050) |
| GAP-06 | P1 | §7.11 | Manage: per-trip requests, travelling, dropped out, Trip full | Done (YAL-050, YAL-051) |
| GAP-07 | P2 | §7.14, §8.7 | Co-host | Done (YAL-053) |
| GAP-08 | P1 | §7.12 | Trip Board messages | Done (YAL-052) |
| GAP-09 | P3 | §7.10 | Mute and unmute trip notifications | Done (YAL-053) |
| GAP-10 | P2 | §7.9 | Profile stats | Done (YAL-055) |
| GAP-11 | P2 | §7.14 | Queries (Send Query) | Done (YAL-054) |
| GAP-12 | P3 | §8.8 | Trip share link | Done (web only) |
| GAP-13 | P1 | §7.3 | Travellers on trip list items | Done (YAL-049) |
| GAP-14 | P1 | §8.1 | Places search from a maps provider | Done (YAL-056) |
| GAP-15 | P1 | §7.8 | Alerts carry the trip they are about | Done (already filled) |

## Assumed endpoints at a glance

Everything the web app calls that is not in the OpenAPI schema today. All go through
`apps/web/src/lib/api/assumed/http.ts`; when one ships, switch the caller to the generated client.

| Method and path | Gap | Web code |
|---|---|---|
| `PATCH /trips/{id}` (edit fields, `full`) | 05, 06 | `features/manage/api.ts` `useUpdateTrip` |
| `DELETE /trips/{id}` | 05 | `useDeleteTrip` |
| `GET /trips/{id}/requests?status=` | 06 | `useTripRequests` |
| `GET /trips/{id}/travellers` | 06 | `useTripTravellers` |
| `PUT /trips/{id}/cohost`, `DELETE /trips/{id}/cohost` | 07 | `useSetCohost` |
| `GET /trips/{id}/messages`, `POST /trips/{id}/messages` | 08 | `features/board/api.ts` |

Fields the web app reads that the schema does not have: `saved`, `is_host`, `is_traveller`,
`my_request`, `cohost_id` on trips (03, 04, 07); `travellers` on trip list items (13);
`home_place` and the profile stats on `Me` (02, 10).

## Error codes the web app reacts to

| Status and `code` | Where | What the user sees |
|---|---|---|
| 409 `trip_full` | accept a request on a full trip | request stays pending, "This trip is full" message |
| 409 `trip_completed` | post to a completed trip's board | "This trip is over, so the chat is closed." |
| 422 (any code) | edit a trip | the response `detail` is shown as the message |
| 422 `seats_below_taken` | edit a trip | same, expected `detail`: seats cannot be fewer than people going |
| 403 `forbidden` | open a board you are not on | the board shows an "only people on the trip" state |
| 404 `not_found` | trip details | "Trip not found" state |

Other failures show a generic "Could not ... Try again" message.

---

## GAP-01: Verify Clerk session tokens (P0)

Login moves to Clerk (phone, email, Google). The web app sends the Clerk session token as
`Authorization: Bearer <token>` on every request.

Needed:
- Verify the token (RS256 via Clerk's JWKS; check `iss`, `exp`, `nbf`, and `azp` against our origins).
- Map the token's `sub` (Clerk user id) to a `User` row, creating it on first request. Suggested
  column: `users.clerk_user_id` (unique). `phone` should become optional.
- Webhook (`user.created`, `user.updated`, `user.deleted`, verified with the Svix signature) to
  keep name, email and phone in sync.
- Retire `POST /v1/auth/otp/request`, `/otp/verify` and `/refresh` and the Redis OTP store once
  mobile also moves to Clerk.

How the web app calls the API (implemented in `apps/web/src/features/auth/TokenBridge.tsx`):
- Header on every request: `Authorization: Bearer <Clerk session token>` (the default session
  token, no custom JWT template). Tokens are short lived (about 60 seconds), so expect fresh
  ones per request; do not cache them server side.
- Claims to use: `sub` (Clerk user id), `iss` (our Clerk instance's issuer URL), `exp`, `nbf`,
  `azp` (the web origin: `http://localhost:5173`, the Vercel preview and production domains).
- Config suggestion: `YALLA_CLERK_ISSUER`, `YALLA_CLERK_JWKS_URL`, `YALLA_CLERK_WEBHOOK_SECRET`.
- CORS: `YALLA_CORS_ORIGINS` must include the web origins above.
- The web app never sends or needs the Clerk secret key.

Used by: every screen.

## GAP-02: Profile ownership (P0)

Clerk owns name, email, phone and avatar. We own the rest. After first sign-in the web app
asks for **gender** and **home base** (needed for Females only trips and concert rides), then
`PATCH /me`.

Needed: `Me` gains `email` and `avatar_url` (optional), `phone` optional, and an
`onboarded: boolean` (or equivalent) so the app knows whether to show onboarding, and
`home_place: PlaceOut | null` (the header shows its city, e.g. "Panjim, Goa").

Used by: Profile (§7.9), header, onboarding.

## GAP-03: Saved trips (P1)

`PUT/DELETE /trips/{id}/save` exist, but nothing returns the saved state.

Needed: `saved: boolean` on `TripOut` and `TripDetail`; optionally `GET /me/saved-trips`.

Until this ships the web heart works only optimistically: the list refetch after a save returns no
`saved` field, so the heart falls back to unsaved.

Used by: heart on trip cards (§7.3), bookmark on trip details (§7.4).

## GAP-04: Viewer relationship flags (P1)

Trip details has three views (visitor, accepted traveller, host) and Trips cards show
"You are hosting". Completed trips are hidden from the list.

Needed on `TripOut` / `TripDetail` (or documented derivation rules for the client):
`is_host: boolean`, `my_request: { id, status } | null`, `is_traveller: boolean`,
and `status` values `open | full | completed | cancelled` (already present).
Completed trips excluded from `GET /trips` by default.

Used by: §7.3, §7.4, §7.10.

## GAP-05: Edit and delete trip (P1)

Needed:
- `PATCH /trips/{id}` (host only; same fields as `TripCreate`, all optional; enforce the same
  rules: 1 to 3 seats, window 15 or 30, not in the past, seats not below `seats_taken`).
- `DELETE /trips/{id}` (host only). Travellers get an alert that the trip was cancelled
  (`AlertKind`: add `trip_cancelled`); the Trip Board closes.

Used by: Edit Trip (§7.13), Delete sheet (§8.6).

Web app status: built against mocks. `PATCH` sends the `TripCreate` fields (minus `title` and
`vehicle`) plus `full`; a `passenger_seats` below `seats_taken` is expected to fail with
`422` and code `seats_below_taken`.

## GAP-06: Manage trip (P1)

Needed:
- `GET /trips/{id}/requests?status=` (host only) for the Requests tab.
- `GET /trips/{id}/travellers` with `status: travelling | dropped_out`.
- `PATCH /trips/{id}` field `full: boolean` ("Trip full" switch blocks accepting more people).
  Accepting a request while `full` fails with a clear error code.
- Dropping out: define how a traveller leaves (`DELETE /trips/{id}/membership`?) and that they
  appear under Dropped out.

Used by: Manage (§7.11), TRIP FULL stamp (§7.10).

Web app status: built against mocks. Accepting while full is expected to return `409` with
code `trip_full`; the app then keeps the request pending and shows a message. Manage also
refreshes the host's Received list after a decision.

## GAP-07: Co-host (P2)

Needed: `PUT/DELETE /trips/{id}/cohost` with `{ user_id }` (host only; user must be a
traveller). `TripDetail.travellers[].role` gains `cohost`. Define permissions (suggested:
may accept and decline requests, may not edit or delete).

Used by: Add Co-host (§7.14, §8.7).

Web app status: built against mocks. The app reads `cohost_id` (nullable) on `TripDetail`
instead of a per-traveller `role` to mark the co-host.

## GAP-08: Trip Board (P1)

Needed:
- `GET /trips/{id}/messages?before=&limit=` and `POST /trips/{id}/messages` `{ text }`.
  Message: `{ id, sender: UserSummary, text, created_at }`.
- Only the host and accepted travellers may read or post. `POST` on a completed trip fails
  (`code: trip_completed`); reads stay allowed (the board is "frozen").
- System lines ("X joined.") as messages with `kind: system`.
- Real time is optional for v1 (the web app polls every few seconds).

Used by: Trip Board (§7.12).

Web app status: built against mocks. The app polls `GET /trips/{id}/messages` every 5 seconds
and reads the full list (oldest first); add `before` and `limit` paging when boards get long.
`POST` returns the created message. Non-members get `403`, posting to a completed trip `409`
with `trip_completed`; the app shows "Chat is unavailable in this channel" for completed trips
without calling the API. Message shape: `{ id, kind: message|system, sender (null for system),
text, created_at }`.

## GAP-09: Mute notifications (P3)

Needed: `PUT/DELETE /trips/{id}/mute`; `muted: boolean` on `TripDetail`.

Used by: three-dot menu (§7.10).

## GAP-10: Profile stats (P2)

Needed on `Me`: `trips_count`, `buddies_count`, `rating` (nullable), `last_trip_at` (nullable),
`age` (nullable), `member_since` (already `created_at`). Rating logic is not designed yet
(spec §13.5); return `null` until it is.

Used by: Profile (§7.9).

Web app status: built against mocks. The app reads these fields from `GET /v1/me` alongside
`home_place` (GAP-02). Settings and About you rows are display-only for now; editing them is
not designed (spec §13).

## GAP-11: Queries (P2)

"Send Query" on trip details is a message from a traveller to the host.

Needed: `POST /trips/{id}/queries` `{ text }` and `GET /trips/{id}/queries` (host only);
`query` alerts already exist in `AlertKind`. Reply flow is not designed yet (spec §7.14).

Used by: Send Query button (§7.4), Queries card (§7.14).

## GAP-12: Trip share link (P3)

Needed: a stable public URL format for a trip (the web app assumes `https://<web-domain>/t/{id}`
and will route it to trip details after sign-in).

Used by: Invite sheet (§8.8).

Web app status: the Invite sheet builds `{origin}/t/{id}` and the app already routes `/t/{id}`
to trip details after sign-in.

## GAP-13: Travellers on trip list items (P1)

Trip cards show up to four overlapping avatars and `{going}/{total} going`. `TripOut` only has
the host and `seats_taken`, so the list cannot draw the avatars.

Needed: `travellers: UserSummary[]` (host first, accepted travellers after, at most 4 is enough)
on each item of `GET /v1/trips`. `TripDetail` already has the full list.

Used by: Trips tab cards (§7.3).

## GAP-14: Places search from a maps provider (P1)

The Location sheet (§8.1) calls `GET /v1/places/search?q=&near=` and expects up to five ranked
suggestions. Today that only searches places already in our database. The product wants real
place autocomplete from a maps provider (Google Places or Mappls, owner's choice).

Needed:
- Keep the same endpoint and response (`PlaceOut[]`: `id`, `name`, `address`, `city`, `lat`,
  `lng`, `timezone`) so the web app needs no change. The provider call runs on the backend, so
  the provider key and any client secret stay server-side.
- Every returned item must have a usable `id`. Either the backend saves a provider place the
  first time it is returned, or it returns a `provider_place_id` and a
  `POST /places/resolve` saves it and returns our `PlaceOut`. Trips and posting use our
  `from_place_id` and `to_place_id` only.
- Bias results by `near` (`lat,lng`) and by the user's country or city.
- Rate limit and cache by query, because the web app sends one request per keystroke until a
  debounce is added. Check the provider's terms on what place data may be stored (Google
  allows only the place id long term).
- Fill in `timezone` for each place; Post a Trip uses the pickup place's local date and time.

Used by: Location sheet on Trips filters and Post a Trip (§8.1), and Social concert rides.

## GAP-15: Alerts carry the trip they are about (P1)

Tapping an alert opens the related screen: a `request` alert opens Manage for that trip, every
other kind opens the trip's details. `AlertOut.trip_id` already exists but is nullable.

Needed: fill `trip_id` for every alert kind that is about a trip (`request`, `accepted`,
`declined`, `query`, `new_trip`, and the new `trip_cancelled` from GAP-05, which should open the
Trips list because the trip is gone). Alerts with no trip stay plain text.

Used by: Alerts (§7.8).
