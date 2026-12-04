# Deploying to Railway

One Railway project, three services: `web`, `bff` and `api`. The api keeps its data in a SQLite file on a volume, so there is no database service to pay for ([ADR 0005](adr/0005-swappable-database.md)). Each app has a `railway.json` next to it with its build and deploy settings. Railway doesn't accept `railway.json` on new services, so apply those settings in each service's settings; the files are the reference.

The repo is an npm workspace, so **web and bff build from the repo root** (they need `packages/*` and the root lockfile). The API builds from `apps/api` with its Dockerfile.

## Services

### api
* Source: this repo. Root directory: `apps/api`. Builder: Dockerfile (`Dockerfile`). Watch: `/apps/api/**`. Healthcheck: `/health`.
* Volume: right-click the service → Attach volume, mount path `/data`.
* Variables:
  * `DATABASE_PROVIDER` = `sqlite`
  * `SQLITE_PATH` = `/data/teamgondal.db`
  * `ADMIN_API_KEY` = a long random string (secret)
  * `CORS_ORIGINS` = `https://teamgondal.com,https://www.teamgondal.com`
* One replica only: the file lives on one volume, and two instances writing to it at once fail. No public domain. Migrations and the content seed run on start.

To move to Postgres later: add a Postgres service, set `DATABASE_PROVIDER=postgres` and `DATABASE_URL=${{Postgres.DATABASE_URL}}`, and copy the data across. No code changes.

### bff
* Source: this repo. Root directory: **empty (repo root)**. Config file: `apps/bff/railway.json`.
* Build: `npm run build -w @tg/bff`. Start: `npm run start -w @tg/bff`. Watch: `/apps/bff/**`, `/packages/**`, `/package-lock.json`. Healthcheck: `/health`.
* Variables:
  * `API_URL` = `http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}`
  * `SITE_URL` = `https://teamgondal.com`
  * `AC_SERVER_HOST`, `AC_SERVER_HTTP_PORT`, `AC_SERVER_PANEL_URL`, `AC_SCHEDULE_TZ`
  * `AC_PANEL_USER`, `AC_PANEL_PASSWORD` (secret: move from web)
  * `ELITE_SERVER_HOST`, `ELITE_SERVER_HTTP_PORT`
  * `FRIEND_PANEL_URL`, `FRIEND_PANEL_USER`, `FRIEND_PANEL_PASSWORD` (secret: move from web)
* **No public domain.** Race control has no sign-in yet; its routes must only be reachable from web.

### web
* Source: this repo. Root directory: **empty (repo root)**. Config file: `apps/web/railway.json`.
* Build: `npm run build -w @tg/web`. Start: `npm run start -w @tg/web`. Watch: `/apps/web/**`, `/packages/**`, `/package-lock.json`. Healthcheck: `/`.
* Variables:
  * `BFF_URL` = `http://${{bff.RAILWAY_PRIVATE_DOMAIN}}:${{bff.PORT}}`
  * `NEXT_PUBLIC_SITE_URL` = `https://teamgondal.com`
  * Remove `API_URL`, `AC_*` and `FRIEND_PANEL_*` once the bff has them.
* Domains: `teamgondal.com` and `www.teamgondal.com`.

If a private `PORT` reference is empty, set `PORT` on that service (`8080` for api, `4100` for bff).

## Order for the first deploy of this layout

1. Create the bff service and its variables (secrets shared from web: promote them to shared variables on web, then Add All on bff).
2. Change web's root directory to the repo root and its build/start commands as above; set `BFF_URL`.
3. On api: attach the `/data` volume and set the SQLite variables above.
4. Push once. api migrates and seeds; bff and web deploy.
5. Check `/`, `/elite`, `/races` and `/race-control`, then remove the old variables from web.
6. Once the site works on SQLite, delete the Postgres service and its volume (copy any events or drivers you added by hand first; content reseeds itself).

## Every day

Push to `main`. Watch patterns redeploy only what changed; a change in `packages/*` redeploys web and bff.
