# Roadmap

## Phase 1: Platform (now)
- [x] Website: two tabs (Team Gondal and Elite Automotive Club), five sections each
- [x] Live server status, live timing, race modes, weekly schedule and [race control](RACE_CONTROL.md)
- [x] Three tiers: web (presentation), bff (view models), api (data) ([ADR 0001](adr/0001-three-tiers-with-bff.md))
- [x] Content in the API, separate from presentation ([ADR 0002](adr/0002-content-vs-presentation.md))
- [x] EF Core migrations; content seeded on an empty database
- [x] Timing tower and steering dock themes with a theme picker ([ADR 0003](adr/0003-themes.md))
- [x] CI for web, bff and api
- [ ] Railway: bff service, panel secrets moved from web to bff

## Phase 2: Accounts ([ADR 0004](adr/0004-identity-in-api.md))
- [ ] ASP.NET Identity in an API `Identity` module
- [ ] Sign in with Discord, then Google/YouTube, Twitch and Steam
- [ ] Session cookie in the BFF; the browser never holds tokens
- [ ] Profiles with linked social accounts
- [ ] Discord roles (admin, steward, driver) replace the admin key and lock race control
- [ ] Theme choice saved on the profile
- [ ] Admin pages for content and events

## Phase 3: Community
- [ ] Forums (`Community` module, Postgres full-text search)
- [ ] Chat (SignalR hub through the BFF), optional Discord bridge
- [ ] Moderation tools
- [ ] Discord bot: event reminders, results posts, role sync

## Phase 4: Shop
- [ ] `Commerce` module with Stripe Checkout and print on demand team wear
- [ ] We never store card data

## Phase 5: Racing data
- [ ] Ingest race results from our server
- [ ] Results pages per event, lap times and fastest laps
- [ ] Championships with points and standings
- [ ] Event sign-ups and grid limits
