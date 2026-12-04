# Deploying to Railway

One Railway project, four services: `web`, `bff`, `api` and `postgres`. Each app has a `railway.json` next to it with its build and deploy settings. Railway doesn't accept `railway.json` on new services, so apply those settings in each service's settings; the files are the reference.

The repo is an npm workspace, so **web and bff build from the repo root** (they need `packages/*` and the root lockfile). The API builds from `apps/api` with its Dockerfile.

## Services

### postgres
New → Database → PostgreSQL.

### api
* Source: this repo. Root directory: `apps/api`. Builder: Dockerfile (`Dockerfile`). Watch: `/apps/api/**`. Healthcheck: `/health`.
* Variables:
  * `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
  * `ADMIN_API_KEY` = a long random string (secret)
  * `CORS_ORIGINS` = `https://teamgondal.com,https://www.teamgondal.com`
* No public domain. Migrations and the content seed run on start.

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

1. Create the bff service and its variables (secrets copied from web by hand).
2. Change web's root directory to the repo root and its build/start commands as above; set `BFF_URL`.
3. Push once. api migrates and seeds; bff and web deploy.
4. Check `/`, `/elite`, `/races` and `/race-control`, then remove the old variables from web.

## Every day

Push to `main`. Watch patterns redeploy only what changed; a change in `packages/*` redeploys web and bff.
