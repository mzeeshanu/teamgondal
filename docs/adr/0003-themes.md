# 0003: Two navigation themes, chosen by the visitor

* Status: accepted
* Date: 2026-12-03

## Context

The top menu sat far from the content. Two concepts tested well: a **timing tower** (the menu as a timing board down the left) and a **steering dock** (a steering wheel dock at the bottom with shift lights). Neither suits every screen.

## Decision

* Build both as themes over the same `ShellModel` from the BFF. Page bodies are shared; only the frame differs.
* Default is **Auto**: tower from 1024 px up, dock below.
* Both frames are rendered on every page. An inline script sets `html[data-theme]` from localStorage before paint; CSS shows one frame. No cookies are read on the server, so every visitor gets the same cached markup and nothing flashes.
* Choosing: a theme button that hops on a first visit until it's opened (no pop-up card), a theme dialog in both frames (live preview, Save/Cancel), and `/settings`.
* Saved in localStorage plus a `tg-theme` cookie; saved on the profile once accounts exist.

## Update 2026-12-04: game menu and personal settings

* A third frame, the **game menu**: the track is a world behind every page that never reloads, and pages slide in front of it. It is now what Auto shows from 1024 px up; the dock still serves phones.
* `html[data-frame]` names the frame actually shown, so CSS no longer repeats the Auto media query.
* `/settings` also stores menu order, hidden sections, accent colour (it overrides `--color-racing`), motion (Full, Calm, Off) and the tab to start on, in localStorage until accounts exist.

## Consequences

* Each page carries both frames' markup (small: two navs).
* A third theme is a new folder under `src/themes` and an id in `@tg/contracts/themes`.
