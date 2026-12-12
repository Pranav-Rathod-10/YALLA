# Architecture Decision Records

One file per decision: context, decision, consequences. Never edit an accepted ADR's
decision; supersede it with a new one.

| ADR | Title | Status |
|---|---|---|
| [0001](0001-monorepo.md) | Monorepo with two thin frontends and one backend | Accepted |
| [0002](0002-fastapi-python-backend.md) | Python + FastAPI backend | Accepted |
| [0003](0003-postgres-postgis.md) | PostgreSQL + PostGIS, geo match instead of text match | Accepted |
| [0004](0004-openapi-generated-client.md) | Generate the TypeScript client from OpenAPI | Accepted |
| [0005](0005-outbox-for-notifications.md) | Transactional outbox for alerts and push | Accepted |
| [0006](0006-time-as-instant-plus-timezone.md) | Store departures as instant + timezone | Accepted |
| [0007](0007-females-only-enforcement.md) | Enforce Females-only on the server | Proposed |
| [0008](0008-web-app-stack.md) | Web app stack: Vite SPA, Tailwind, Clerk, Vercel | Proposed |
| [0009](0009-clerk-authentication.md) | Clerk for authentication | Proposed |
