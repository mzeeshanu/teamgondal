# 0005: SQLite now, Postgres when needed, chosen by configuration

* Status: accepted
* Date: 2026-12-04

## Context

The site's data is small: content, events and drivers. A Postgres service runs around the clock and is billed for as long as it runs, even when the site is quiet, and the Railway budget is tight. The data will grow later (accounts, forums, a shop), so a switch back to Postgres has to be cheap.

## Decision

* The api depends only on `AppDbContext`. Which database sits behind it is chosen at startup by a factory, `DatabaseProvider.FromConfiguration`, and registered through dependency injection (`AddAppDatabase`).
* Two providers: `SqliteProvider` (one file on a volume) and `PostgresProvider`. Each has a small `AppDbContext` subclass that owns its migrations (`Migrations/Sqlite`, `Migrations/Postgres`) and anything only that database needs: dates stored as numbers on SQLite, `jsonb` on Postgres.
* `DATABASE_PROVIDER=sqlite|postgres` picks one. Left unset: Postgres if `DATABASE_URL` is set, otherwise SQLite. A fresh checkout runs with no database server.
* Production runs on SQLite at `/data/teamgondal.db`, on a Railway volume mounted into the api service.
* Tests run the real app on a throwaway SQLite file, migrated the same way production is.

## Consequences

* No database service to pay for; the volume costs cents.
* With SQLite the api must run as **one instance** (the file is on one volume) and restarts briefly on deploy. That is fine at this size.
* Every model change needs a migration for **each** provider:
  ```bash
  dotnet ef migrations add <Name> --context SqliteDbContext   --output-dir Migrations/Sqlite   --namespace TeamGondal.Api.Migrations.Sqlite
  dotnet ef migrations add <Name> --context PostgresDbContext --output-dir Migrations/Postgres --namespace TeamGondal.Api.Migrations.Postgres
  ```
* Code must stay off provider-only features (raw SQL, `ILike`, full-text search) unless the provider class hides them.
* **When to switch back to Postgres:** more than one api instance, many writes at once (chat), or full-text search for forums. To switch, add a Postgres service, set `DATABASE_PROVIDER=postgres` and `DATABASE_URL`, and copy the data across. No code changes.
