# Team Gondal

The home of **Team Gondal**, the sim racing community from [techyGondal](https://techygondal.com). Live at **[teamgondal.com](https://teamgondal.com)**.

## What's inside

| Path | What | Stack |
| --- | --- | --- |
| `apps/web` | Public website: presentation and themes only | Next.js 15, React 19, Tailwind CSS 4 |
| `apps/bff` | Backend for frontend: page view models, caching, server panels, Discord | Node 22, Hono, TypeScript |
| `apps/api` | Data and business rules: content, events, drivers (accounts next) | ASP.NET Core (.NET 10), EF Core, SQLite (Postgres-ready) |
| `packages/contracts` | View-model schemas shared by bff and web | TypeScript, zod |
| `packages/api-client` | Typed API client generated from the OpenAPI spec | openapi-typescript |
| `docs` | Architecture, decisions, roadmap, deployment | |

How the pieces fit: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Everything deploys to [Railway](https://railway.com): `web`, `bff` and `api` (with its SQLite file on a volume). See [docs/DEPLOY.md](docs/DEPLOY.md).

Content (brands, crew, Discord servers, videos, games, mod links) lives in the API and is changed with `PUT /api/content/*` and the admin key. Race modes and the weekly schedule are run from `/race-control`; see [Race control](docs/RACE_CONTROL.md).

## Run it locally

Requirements: Node 22+ and the .NET 10 SDK. No database server: the API uses a SQLite file by default.

```bash
npm install                      # once, at the repo root (npm workspaces)

# 1. API (http://localhost:5231, OpenAPI at /openapi/v1.json). Creates App_Data/teamgondal.db, migrates and seeds on start.
#    To use Postgres instead, add DATABASE_PROVIDER=postgres and ConnectionStrings__Default=... (see docs/adr/0005).
ADMIN_API_KEY=dev-key dotnet run --project apps/api/src/TeamGondal.Api --urls http://localhost:5231

# 2. BFF (http://localhost:4100). Copy apps/bff/.env.example to apps/bff/.env first.
npm run dev:bff

# 3. Web (http://localhost:3000)
BFF_URL=http://localhost:4100 npm run dev:web
```

Without panel logins in `apps/bff/.env`, pages show their "can't be read right now" states for panel data. Everything else works.

Create a test event:

```bash
curl -X POST http://localhost:5231/api/events   -H "Content-Type: application/json" -H "X-Admin-Key: dev-key"   -d '{"title":"Friday Night Race","game":"Assetto Corsa","track":"Nordschleife","carClass":"GT3","startsAt":"2026-11-06T03:00:00Z"}'
```

After changing the API's endpoints, save its spec and regenerate the client:

```bash
curl http://localhost:5231/openapi/v1.json -o packages/api-client/openapi.json
npm run generate -w @tg/api-client
```

## Tests

```bash
npm run lint && npm run typecheck && npm test   # web and bff
npm run build -w @tg/web
(cd apps/api && dotnet test)
```

CI runs all of them on every push and pull request (`.github/workflows/ci.yml`).

## Docs

* [Architecture](docs/ARCHITECTURE.md)
* [Decisions (ADRs)](docs/adr/)
* [Race control](docs/RACE_CONTROL.md)
* [Roadmap](docs/ROADMAP.md)
* [Deploying to Railway](docs/DEPLOY.md)
