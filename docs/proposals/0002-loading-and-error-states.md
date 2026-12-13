# 0002. Loading, error and offline states

- Proposed by: Pranav
- Date: 2026-12-13
- Tracker: YAL-046
- Status: draft

## Problem
Spec section 13.13 lists empty and error states for network failures, loading skeletons and
offline behaviour as "not designed yet". The web app already shows a skeleton while each list
loads and a "Try again" state when a list fails (added screen by screen), but two cases have no
design: a screen that crashes or a page file that fails to download, and the device going offline.

## Options considered
1. Keep per-screen states only. A crash shows the router's raw error page and offline looks like
   random failures.
2. Add one app-wide error screen and a small offline banner, keep the per-screen states.
3. Full offline mode with cached data and queued actions. Needs product rules for what can be
   done offline (for example, can a request be sent later).

## Recommendation and why
Option 2. It covers the two missing cases with the least invented behaviour:
- **Error screen** for crashes and failed page loads: title "Something went wrong", short text,
  a **Try again** button (reloads) and a **Go home** link. No technical details are shown.
- **Offline banner** pinned to the top of the app column: "You are offline. Some things may not
  load." It disappears when the connection returns. Screens keep showing already loaded data and
  their own error state when a request fails.
- Skeletons stay as they are (grey blocks shaped like the content).
Option 3 can follow once the owner decides what is allowed offline.

## Open questions
- Wording of the two messages.
- Should writes (send request, post trip) be blocked while offline, or just fail with the
  existing "Try again" messages? This proposal keeps them failing normally.

## Discussion log
<!-- date · person · comment -->
