# Architecture

```
                 teamgondal.com
                       │
               ┌───────▼────────┐  private network   ┌──────────────┐  private network  ┌───────────────┐
  Browser ────►│ web  (Next.js) ├───────────────────►│ bff  (Hono)  ├──────────────────►│ api  (.NET 10)│
               └────────────────┘      BFF_URL       └──────┬───────┘      API_URL      └──────┬────────┘
                presentation only                           │ also reads                       │ DATABASE_PROVIDER
                                                            ▼                           ┌──────▼───────┐
                                         AC panels · Elite's panel · Discord · live feed│ SQLite file  │
                                                                                        │ (or Postgres)│
                                                                                        └──────────────┘
```

Three tiers, one direction. Each tier only talks to the one to its right.

| Tier | Folder | Owns | Never does |
| --- | --- | --- | --- |
| **web** | `apps/web` | Markup, themes, UI copy, routing | Call the API, panels or Discord; hold secrets |
| **bff** | `apps/bff` | One view model per page, aggregation, caching, external reads, panel logins | Store data; render markup |
| **api** | `apps/api` | Data and business rules, validation, migrations | Know about pages or themes |

Shared packages:

| Package | What |
| --- | --- |
| `packages/contracts` (`@tg/contracts`) | zod schemas and TS types for everything the BFF sends the web app, plus routes and theme ids. Data only. |
| `packages/api-client` (`@tg/api-client`) | Typed client for the API, generated from its OpenAPI spec (`npm run generate -w @tg/api-client`). Used by the BFF only. |

Decisions are recorded in [docs/adr](adr/).

## Content vs presentation

The rule from [ADR 0002](adr/0002-content-vs-presentation.md):

1. **Content** lives in the API's `Content` module: brands (both tabs), crew, Discord servers, videos, hero clips, games, ticker words, mod download links and a few settings. It is plain data: no markup, no CSS, no layout. Long text allows paragraphs and `[text](url)` links, nothing else.
2. **View models** are built by the BFF, one per page (`HubPage`, `RacesPage`, `ShellModel`…). They merge content with live data and carry no styling.
3. **Presentation** is the web app. Pages take a view model and render it; a theme supplies the frame. Words that only exist to label the UI (button text, tile captions, ledes) stay in the web app.

So: changing a theme never touches data, and changing content never touches markup.

## Web

* `src/data/bff.ts` is the only data source. Server components call `bff.shell()` and `bff.page(key, tab)`.
* ESLint blocks `@/lib/*`, `@tg/api-client` and `process.env` outside `src/data/bff.ts` and `src/site.ts`.
* Pages render on request, never at build time: Railway's private network isn't up during builds, so the BFF can't be reached then. `src/data/bff.ts` calls `connection()` before each read to make that so. Each BFF read is cached for its own number of seconds (stale-while-revalidate), so most requests never reach the BFF. If a refresh fails the last good data is served; with nothing cached, the error screen shows.
* The browser polls `/api/live` and `/api/live/map`; those route handlers forward to the BFF. Nothing else of the BFF is reachable from the browser.
* Race control's server actions post to the BFF and redirect back with `?ok=` or `?error=`.
* Shared section bodies live in `src/sections/*`, so both tabs render the same templates.

### Themes

[ADR 0003](adr/0003-themes.md). Three frames, the same `ShellModel`:

* **Game menu** (`src/themes/game`): the track photo is a world fixed behind every page that only moves (it pans to each menu item, blurs when a page is open). Home is a title screen (`GameHome`): a big menu and a preview card that changes with the highlighted item. Other pages slide in as a panel with the menu as a rail beside them. Keys: arrows move, Enter opens, Esc goes back, Q/E switch tabs. On phones the card sits above the menu, a tap highlights an item and a second tap opens it, a vertical swipe moves through the menu and a sideways swipe switches tabs (the new tab's world wipes in). Pages slide up as a panel under a strip of the world, with the menu as a rail along the bottom. Upright screens play 9:16 cuts of the clips (`<name>-p.mp4`, reframed by a car detector so the crop follows the action); a clip without one falls back to the landscape file.

* **Timing tower** (`src/themes/tower`): a 280 px rail of timing rows (P1–P5 with a live figure each), the brand switch, server status and tools. Below 1024 px it becomes a top bar with a drawer.
* **Steering dock** (`src/themes/dock`): a slim top bar, plus a bottom dock with shift lights that fill with drivers, an LCD for Drive and four section buttons. Full width on phones.
* **Auto** (default): the game menu on every screen.

Every frame is in every page. `ThemeScript` sets `html[data-theme]` (the choice) and `html[data-frame]` (the frame shown) before paint, and CSS shows one frame. It also applies the visitor's accent colour and motion setting (`src/themes/prefs.ts`: menu order, hidden sections, accent, motion, start tab; saved in localStorage as `tg-prefs`). The server never needs the choice, so pages stay static and nothing flashes. The choice is saved in localStorage and a `tg-theme` cookie, and moves to the profile once accounts exist. It can be changed from the theme button in every frame (it hops on a first visit until the picker has been opened once) or `/settings`.

## BFF

Hono on Node 22, built with tsup, tested with vitest.

| Method | Route | Used by |
| --- | --- | --- |
| GET | `/health` | Railway |
| GET | `/v1/shell` | every page (frame, nav, live counts) |
| GET | `/v1/pages/{hub,leaderboard,races,live,drivers,about}?tab=gondal\|elite` | pages |
| GET | `/v1/live`, `/v1/live/map?t=` | the browser, through web's `/api/live*` |
| GET | `/v1/race-control?from=` | `/race-control` |
| POST | `/v1/race-control/{start,back-to-schedule,schedule,unschedule,setup}` | race control actions |

* `src/sources/*` read the outside world (API, panels, Discord, live feed). `src/views/*` turn that into view models.
* Caching is in memory: `swr(ttl, fn, { maxStaleMs })` serves stale data while it refreshes, and keeps the last good value when a source fails. Race control actions clear the race caches.
* Tests check every page on both tabs against the contracts.
* The BFF has no public domain. Race control has no sign-in yet, so its routes must stay private.

## API

A modular monolith: one deployable, split by feature under `src/TeamGondal.Api/Modules`. Each module has its own entities, EF configuration and endpoints.

| Module | Routes | Auth |
| --- | --- | --- |
| Racing | `GET /api/events`, `/api/events/{id}`, `/api/drivers`, `/api/drivers/{id}`; `POST`/`DELETE` | writes: `X-Admin-Key` |
| Content | `GET /api/content` (the whole bundle); `PUT /api/content/{brands,crew,servers,videos,hero-clips,games,ticker,mods,settings}` (replace all) | writes: `X-Admin-Key` |

Later modules: `Identity`, `Community`, `Commerce` ([ADR 0004](adr/0004-identity-in-api.md), [Roadmap](ROADMAP.md)).

### Data

EF Core, on **SQLite or Postgres**, chosen by configuration ([ADR 0005](adr/0005-swappable-database.md)). Code only sees `AppDbContext`. `DatabaseProvider.FromConfiguration` (a factory) picks `SqliteProvider` or `PostgresProvider`, and `AddAppDatabase` registers it with dependency injection. Each provider has its own context subclass and migrations (`Migrations/Sqlite`, `Migrations/Postgres`).

On startup the chosen provider applies its migrations, then seeds an empty content store with the site's original content.

A model change needs a migration for each provider:

```bash
cd apps/api/src/TeamGondal.Api
dotnet tool restore
dotnet ef migrations add <Name> --context SqliteDbContext   --output-dir Migrations/Sqlite   --namespace TeamGondal.Api.Migrations.Sqlite
dotnet ef migrations add <Name> --context PostgresDbContext --output-dir Migrations/Postgres --namespace TeamGondal.Api.Migrations.Postgres
```

On Postgres, Railway provides `DATABASE_URL` as a `postgresql://` URI; `ConnectionStrings.Resolve` converts it for Npgsql.

## Configuration

| Service | Variable | Purpose |
| --- | --- | --- |
| api | `DATABASE_PROVIDER` | `sqlite` or `postgres`. Unset: Postgres if `DATABASE_URL` is set, else SQLite |
| api | `SQLITE_PATH` | SQLite file (default `App_Data/teamgondal.db`; production `/data/teamgondal.db` on a volume) |
| api | `DATABASE_URL` | Postgres only: reference to the Postgres service |
| api | `ADMIN_API_KEY` | Protects write endpoints until Discord sign-in |
| bff | `ADMIN_API_KEY` | Same value as the API's: the admin console's content edits (background clips) |
| api | `CORS_ORIGINS` | Comma-separated origins allowed for browser calls |
| bff | `API_URL` | Private URL of the API |
| bff | `SITE_URL` | Canonical site URL, for the shell |
| bff | `AC_SERVER_HOST`, `AC_SERVER_HTTP_PORT`, `AC_SERVER_PANEL_URL` | Our Assetto Corsa server and its panel |
| bff | `AC_PANEL_USER`, `AC_PANEL_PASSWORD` | Panel account with the Write role (secret) |
| bff | `AC_SCHEDULE_TZ` | Time zone of the weekly schedule (default `America/Denver`) |
| bff | `ELITE_SERVER_HOST`, `ELITE_SERVER_HTTP_PORT` | Elite Automotive Club's server |
| bff | `FRIEND_PANEL_URL`, `FRIEND_PANEL_USER`, `FRIEND_PANEL_PASSWORD` | Elite's panel, read only (secret) |
| web | `BFF_URL` | Private URL of the BFF |
| web | `NEXT_PUBLIC_SITE_URL` | Canonical site URL |
