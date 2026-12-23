# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versions follow [SemVer](https://semver.org).

## [Unreleased]

### Added
- AGENTS.md with ownership, zero-rupee stack, PR and testing conventions; CLAUDE.md imports it (YAL-059).
- API accepts Clerk session tokens (JWKS, iss/azp checks), creates and syncs users from token claims, links existing phone/email accounts; OTP still works; migration 0011 (GAP-01, ADR 0009) (YAL-057).
- Place search fills up with free OpenStreetMap suggestions from Photon, saved as our places with timezone, cached 24 h, falls back to local on failure; migration 0010 (GAP-14) (YAL-056).
- Profile: home place, onboarded flag, email, avatar, age and trip stats on `/me`; phone optional; migration 0009 (GAP-02, GAP-10) (YAL-055).
- Queries: ask the host before requesting, one reply from host or co-host, alerts both ways; proposal 0003; migration 0008 (GAP-11) (YAL-054).
- Co-host (accept and decline, not edit) and mute a trip's push notifications; migration 0007 (GAP-07, GAP-09) (YAL-053).
- Trip Board messages with system lines; posting closes 48 hours after the trip, then the board is read-only; `board_open` on trips; migration 0006 (GAP-08) (YAL-052).
- Manage endpoints: per-trip requests, travellers with dropped out, and leaving a trip; migration 0005 (GAP-06) (YAL-051).
- Edit (`PATCH`) and delete (`DELETE`) a trip, the host's Trip full switch, and `trip_cancelled` alerts; migration 0004 (GAP-05, GAP-06) (YAL-050).
- Trips carry viewer flags `saved`, `is_host`, `is_traveller`, `my_request` and up to four `travellers` on list items (GAP-03, GAP-04, GAP-13) (YAL-049).
- Separate start and end search radius: `from_radius_km` and `to_radius_km` on `GET /v1/trips`, each overriding `radius_km` for its side (YAL-048).
- Runbook (`docs/runbook.md`) covering local setup, tests, configuration and open work.
- Repo scaffold: gitignore, editorconfig, PR and issue templates, CODEOWNERS (YAL-003).
- Pre-commit with ruff, black, prettier, gitleaks and a Conventional Commits check (YAL-004).
- GitHub rulesets and repo settings as code (YAL-005).
- Spec imported; app renamed from Bla Bla Goa to Yalla and widened to any city (YAL-001).
- Architecture, data flow, data model and API docs; ADRs 0001-0007 (YAL-006).
- Feature tracker CSV, proposal template, contributing guide.
- Join requests: send (optional 1024-char message), accept, decline, cancel, Sent/Received lists; instant join; row-locked seats (YAL-022).
- Females only enforced on the server (visible to all, only women can request or instant-join); can_request on trip responses (YAL-023, ADR 0007).
- Events list (any city, local times) and Home to Event / Event to Home ride search using the user's home place (YAL-024).
- Alerts for requests and decisions, mark as read, transactional outbox drained by an arq worker (YAL-025, ADR 0005).
- make seed: demo places, users, trips and events across Goa, Mumbai, Bengaluru and Dubai (YAL-026).
- @yalla/api-client generated from OpenAPI with pnpm gen:api; CI fails on drift (YAL-030, ADR 0004).
- Thin web client (Vite + React): login, trips with filters, details and request, post a trip, requests, alerts (YAL-031).
- Expo SDK 58 mobile skeleton: Expo Router tabs, OTP login, trips, trip details and request, requests, events (YAL-032).
- EAS build profiles (preview APK, production AAB) and mobile CI; manual APK workflow (YAL-033).
- Web app rebuild, tooling foundation: React 19, Vite, strict TypeScript, ESLint, Tailwind with spec tokens, self-hosted fonts, typed env, Vitest, Vercel config (YAL-034).
- Web app rebuild, app shell: router with lazy routes, query provider, API client wrapper, MSW mocks with spec sample data, phone-width frame, splash, header, floating tab bar, tab and stack layouts, not found page; backend gaps handoff started (YAL-035).
- Web app rebuild, UI kit: button, chip, pill, status pill, card, avatar, avatar stack, switch, stepper, segmented control, bottom sheet, popover menu, toast, empty state, skeleton, plus a dev-only /kit gallery (YAL-036).
- Web app rebuild, Clerk sign-in: proposal 0001 and ADR 0009, Clerk provider with missing-key screen, sign-in and sign-up pages themed with design tokens, route guard, session token sent with API calls, Clerk user in the header (YAL-037).
- Web app Home and places: shortcut cards, weekend getaways, Yalla Picks, place search hook and Location sheet with suggestions and current location (YAL-038).
- Web app Trips tab: trip cards, date strip, Destination, Start point and Departure time filters synced to the URL, empty state, save from heart, hosting and full labels, Post a trip button (YAL-039).
- Web app Post a Trip: form with Destination, Starting from, Date and Departure sheets, seats stepper, Joining, Females only and Share cost, validation message, create trip and return to Trips (YAL-040).
- Web app Trip details: visitor, accepted traveller and host views, route card, details and travellers cards, Request to Join sheet with send and cancel, trip actions menu, Trip full stamp, host Players, Add Co-host and Queries cards (YAL-041).
- Web app Requests tab: Sent and Received lists with status pills, accept and decline on received requests (YAL-042).
- Web app host tools: Manage screen (Requests, Travelling, Dropped out), Trip full switch, edit and delete trip, co-host and invite sheets with copy link and shared `/t/{id}` links (YAL-043).
- Web app Trip Board: group chat for the host and accepted travellers with day pills, system lines, incoming and outgoing bubbles, sending with rollback on failure, 5-second polling, and a frozen read-only board for completed trips (YAL-044).
- Web app host view polish: received requests open Manage, Trip full switch moved into the Manage header, Co-host row shows the co-host's name, Invite row on the host view (YAL-043).
- Web app Social, Alerts and Profile: Big concerts list with Home to Concert and Concert to Home ride sheet that sets the Trips filters, Alerts list that is marked read on open, Profile with stats, About you, Settings rows and Log out through Clerk (YAL-045).
- Web app alerts open the related screen when tapped: Manage for new requests, the trip for everything else (YAL-045).
- Web app quality and launch: error screen and offline banner (proposal 0002), automated accessibility checks on every screen and a contrast review, Playwright mobile e2e for the acceptance checklist, vendor chunk splitting and font preload, web manifest and icons, Vercel deployment guide, final backend gaps handoff (YAL-046).
- Web trip search by distance with separate start and end radius, and a working Current location (YAL-061).
- Mobile trip search with separate start and end radius, address search and current location (YAL-065).
- Web: Send Query with host replies, saved Mute Notifications and a real calendar file (YAL-063).
- Mobile trip chat, queries with replies, role-aware trip page and tab icons; signing out clears cached data (YAL-066).
- Post a trip from the mobile app (YAL-067).
- Guide and proposal for an MCP server so AI agents can use Yalla (YAL-068).
- Ride time and live arrival time, Start ride, route checkpoints, and no overlapping trips (YAL-070).
- AI assistants can find, book, chat and host through an MCP server, with permissions, daily limits and Disconnect; saved places (YAL-071).
- Shared trip and event links open a public page with a preview, and signing in returns to it; past events are hidden (YAL-073).
- Profile has Saved places and AI assistants, with activity and Disconnect (YAL-074).
- Rides between cities: 141 built-in cities with old and Hindi names, wider automatic search radius, realistic times for long drives, next-day arrivals, small map credit and an About page (YAL-075).
- Offer seats in your own car with a fair price per seat (suggested and limited from the real route), up to 6 seats, one-time driver confirmation, 14 rides in 7 days, All/Cabs/Cars filter; migration 0014 (YAL-076).
- Sales speech, growth plan for drivers and riders, and a checklist against the Maharashtra carpool rules in `docs/growth` (YAL-077).
- Phone app: Profile tab, request cards with the rider's message, place search keeps every letter, empty message on Social; demo people have neutral names (YAL-079).
- Phone app matches the web and the prototype: named header with alert bell, four floating tabs, alerts history, new chat, requests, social, manage, edit, saved places and AI assistants screens; form rules shared by both apps (YAL-081).

### Fixed
- Mobile app runs in a web browser: token storage falls back to localStorage where expo-secure-store has no web support; Expo patch updates so expo-doctor passes again (YAL-047).
- Departure-time filter now wraps past midnight (YAL-B01).
- Trip place filters match by distance (PostGIS) with text as fallback; place search can rank by distance (YAL-B02).
- Trip list hides departed, cancelled and completed trips and supports a local date filter (YAL-B05).
- Place search stays in India and the Gulf, leans towards your home place and lists areas before shops (YAL-062).
- Saving a trip and marking alerts read work on web again: empty 204 replies no longer count as failures (YAL-060).
- The API refuses AI agent tokens, and limits are now settings (YAL-069).
- The mobile app stays signed in instead of failing 15 minutes after signing in (YAL-072).

### Changed
- Web app calls the generated API client for every endpoint; the assumed endpoint layer is removed and all backend gaps are marked done (YAL-058).
- Trips use passenger_seats (1-3, host excluded) and seats_taken; seats_total/going removed with a data migration (YAL-B03).
- Trips store departs_at (instant) + timezone; API returns ISO 8601 local times and window_ends_at (YAL-B04, ADR 0006).
- Mobile: Expo patch updates so expo-doctor passes (YAL-064).
- The host sets the price for seats in their own car, without a limit; owner to-do list in `akashdeep/things-to-do.md`; `start.sh` for free hosting (YAL-078).
- Web follows the prototype more closely (drawings, concert colours, avatar colours, heading font, chat header), the Trips date strip filters by day, and colours, labels and formats move to `@yalla/shared` for both apps (YAL-080).
