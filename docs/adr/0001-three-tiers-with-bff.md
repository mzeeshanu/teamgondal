# 0001: Three tiers with a backend for frontend

* Status: accepted
* Date: 2026-12-03

## Context

The Next.js app read everything itself: two hosting panels (with their passwords), Discord, the live feed, the API, and content hard-coded in TypeScript. Adding accounts, social logins, forums, chat and a shop on top of that would put secrets, sessions and business rules in the presentation layer.

## Decision

Split into three tiers that each talk only to the next:

* **web** (Next.js): presentation only.
* **bff** (TypeScript, Hono): one view model per page, aggregation, caching, every external read, and later the session cookie and OAuth flows.
* **api** (.NET 10 modular monolith): data and business rules.

The BFF has no public domain. The browser reaches only the live feed, through web's `/api/live*` routes. The web app imports BFF types from `@tg/contracts`; the BFF calls the API with a client generated from its OpenAPI spec.

## Consequences

* Panel credentials live on the bff service only.
* Pages are simple and fast to change; a new client (an app, a Discord bot) can reuse the BFF or call the API.
* One more service to deploy and watch. Local dev runs three processes.
* The BFF is TypeScript so it shares types with the web app; the API stays .NET for its strengths in data, identity and long-term business logic.
