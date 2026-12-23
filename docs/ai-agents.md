# AI agents (MCP)

Yalla has an MCP server at `/mcp`, so an AI assistant can find and book rides for a person. The
design and the owner's decisions are in
[proposal 0004](proposals/0004-mcp-server-for-ai-agents.md).

## How it fits together

- `services/api/app/mcp/server.py`: the tools. Each one calls the same services as the apps.
- `services/api/app/mcp/auth.py`: checks the pass (OAuth access token) and its permissions.
- `services/api/app/services/agents.py`: connections, daily limits, the activity log.
- `services/api/app/services/matching.py`: ranks rides.

| Permission      | Tools                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------- |
| `yalla:read`    | `search_places`, `list_saved_places`, `find_rides`, `get_ride`, `my_rides`               |
| `yalla:book`    | `book_ride`, `cancel_booking`                                                            |
| `yalla:chat`    | `ask_host`, `read_questions`, `reply_to_question`, `read_chat`, `send_message`           |
| `yalla:host`    | `post_trip`, `edit_trip`, `delete_trip`, `start_ride`, `join_requests`, `decide_request` |
| `yalla:profile` | `get_profile`, `update_profile`, `save_place`                                            |

`yalla:read` is always needed. A disconnected assistant stays blocked until the person allows it
again, because it may hold a refresh token that renews itself for years.

## Try it on your machine

With the API running, sign in once in the app, then:

```bash
cd services/api
uv run python -m app.mcp.dev_token +919800000001
```

Send the printed pass as `Authorization: Bearer …` to `http://localhost:8000/mcp`, for example
from the MCP Inspector. These passes last a day and never work when `YALLA_ENV=prod`.

## Before real assistants can connect

1. Deploy the API and set `YALLA_MCP_URL` to its public address, ending in `/mcp`.
2. Set `YALLA_CLERK_ISSUER`.
3. In Clerk, under **OAuth applications**: create the five permissions above, turn on
   **Include Audience**, **Publish CIMD support** (and DCR for older assistants), make
   `yalla:read` a default scope, and keep the consent screen on.

Every limit is a setting: see the `YALLA_AGENT_*` lines in `services/api/.env.example`.
