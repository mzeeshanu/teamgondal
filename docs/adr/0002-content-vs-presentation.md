# 0002: Content is separate from presentation

* Status: accepted
* Date: 2026-12-03

## Context

Crew bios, Discord servers, videos, brand text and mod links were TypeScript constants next to the markup. Changing a sentence meant a code change and a deploy, and a redesign risked the words.

## Decision

* **Content** is stored in the API's `Content` module (its database: SQLite now, see ADR 0005) and edited through admin endpoints now, admin pages later. It is plain data. Long text allows paragraphs and `[text](url)` links only, rendered by the web app's `RichText` without injecting HTML.
* **View models** (BFF) combine content with live data. No styling, no UI labels.
* **Presentation** (web) owns markup, themes and UI microcopy: button labels, tile captions, ledes and empty states.

The line: if an editor would change it without a designer, it's content. If it only exists because of the layout, it's presentation.

## Consequences

* Content edits need no deploy (BFF caches for a minute).
* Themes can change completely without touching data.
* The web app keeps a tiny static identity (`src/site.ts`: name and URL) for metadata and the build-time frame.
* The seed in `ContentSeed.cs` holds the original content for empty databases.
