# 0004: Accounts live in our own API

* Status: accepted (not built yet: Phase 2)
* Date: 2026-12-03

## Context

Profiles, sign-up, social account linking, forums, chat and a shop all need one identity. Options were a hosted identity provider or our own.

## Decision

* ASP.NET Identity in an API `Identity` module, with external logins: Discord first, then Google/YouTube, Twitch and Steam (OpenID).
* The BFF runs the OAuth flows and keeps an httpOnly, same-site session cookie. It calls the API with a short-lived token. The browser never sees tokens.
* Discord roles map to site roles (admin, steward, driver) and replace the admin key, which also locks race control.
* Linked social accounts are stored per profile so profiles can show them.

## Consequences

* No per-user fees and full control of the data; we own security updates and password handling (social logins first keeps passwords rare).
* Forums (`Community`) and the shop (`Commerce`) attach to the same user id.
