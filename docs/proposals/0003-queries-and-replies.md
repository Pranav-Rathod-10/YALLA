# 0003. Queries with one host reply

- Proposed by: Akash
- Date: 2026-12-14
- Tracker: YAL-054
- Status: accepted (Akash, owner since 2026-12-14)

## Problem
"Send Query" lets a rider ask the host something before requesting (spec 7.4). The spec
(7.14) shows a host-only Queries card but leaves the reply flow undesigned (section 13).
Without a reply, the host has no way to answer.

## Options considered
1. Queries are one-way; the host answers only after accepting, on the Trip Board.
2. **One reply per query** from the host or co-host, shown to the asker, with an alert.
3. A full direct-message thread between rider and host.

## Recommendation and why
Option 2. It covers the common pre-booking questions (luggage, pickup point, AC) without
building a second chat system. Longer conversations move to the Trip Board once the rider
joins, which already has the 48-hour window.

API: `POST /v1/trips/{id}/queries`, `GET /v1/trips/{id}/queries` (managers see all, others
their own), `POST /v1/trips/{id}/queries/{query_id}/reply`. Both directions create a
`query` alert with the trip id.

## Open questions
- Should a host be able to reply more than once (edit the reply)? Today a second reply
  overwrites the first.
- Rate limits on queries per rider per trip (spam).

## Discussion log
- 2026-12-14 · Akash · Accepted while taking over development from Pranav.
