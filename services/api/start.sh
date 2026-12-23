#!/bin/sh
# One-process start for small hosts (Render free): update the database, then serve.
# No worker runs here: until a push provider exists it only writes log lines (docs/runbook.md).
set -e
alembic upgrade head
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --proxy-headers --forwarded-allow-ips '*'
