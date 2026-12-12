# Race control

Switch the Assetto Corsa server between race modes and set its weekly schedule from
teamgondal.com, without opening the AssettoHosting panel.

## Pages

| Page | Who | What |
|---|---|---|
| `/race-control` | Anyone (no sign in; in the menu, not indexed by search engines) | Set up a race from any track and cars on the server, start any mode now, set each mode's weekly days and start time, go back to the schedule after an override. |
| `/races` | Everyone | What's coming up this week, each mode's cars and track, and which mods to install. |

## How it works

- **Race modes are the panel's custom races.** Each mode in `tools/ac/presets.json` becomes a custom race in the panel, matched by name.
- **The schedule lives in the panel too.** The panel's scheduler starts races on time, even when the website is down. Each mode can have one weekly rule: some days at one time.
- **The panel repeats schedules in UTC.** The website converts days and times to and from `AC_SCHEDULE_TZ` (default `America/Denver`).
  - After a daylight saving change, a start shows an hour off. Open race control and press Save on that mode again to fix it.
- **Upload content sends cars and tracks straight from the browser.** Drop a folder from `assettocorsa\content` or a `.zip` mod archive under the Upload content tab.
  - The browser filters out 3D models (`.kn5`), textures and audio before uploading, so only the small server data and UI files are sent to AssettoHosting.
  - After uploading, Race control waits for the panel to pick up the new folder (up to 35 seconds) and gives a one-click link to set up a race with the uploaded track and cars pre-selected.
- **Set up a race builds a custom race from the form.** Pick a track, any cars and the session lengths, then Start now or Save as a mode.
  - The grid fills every pit box, taking the cars in turn.
  - It saves under the name you give. "Quick Race" is the default, so ad hoc races reuse one slot. Using a mode's name changes that mode.
  - "Use as a starting point" on a mode fills the form with that mode's track and cars.
  - A preset changed this way goes back to `tools/ac/presets.json` the next time the sync runs.
- **Start now overrides the schedule.** The mode stays on until the next scheduled start.
  - "Back to schedule" starts whichever mode the schedule says should be on now.
- **The BFF signs in to the panel as `teamgondal-web`.** That account has the Write role. The panel has no write API, so the BFF uses the same form posts as the panel's own buttons; see `apps/bff/src/sources/acPanel.ts`. The page and its buttons are in `apps/web/src/app/race-control`; they call the BFF's private `/v1/race-control/*` routes.

## Adding or changing a mode

1. Edit `tools/ac/presets.json`. Set the name, track, layout, cars and sessions, using the folder names from `assettocorsa\content`.
2. Install any new car or track locally with Content Manager.
3. Run the sync. It uploads whatever the server is missing from your local install, then creates or updates the races:

   ```
   node --env-file=tools/ac/.env tools/ac/sync.mjs
   ```

   Add `--dry` to see what would change first.
4. If a mode uses a mod, add its creator and a download link to the content store (`PUT /api/content/mods` with the admin key, folder name as the key) so `/races` can show it.
   - Link only to free mods or to the creator's own page.
   - Never re-host paid mods.

## Missing content in Content Manager

The standard AssettoHosting plan runs Kunos' acServer, which can't tell Content Manager where to download missing mods. Only their Traffic plan (AssettoServer) can. Instead, `/races` lists each mode's mods with download links.

Kunos cars and tracks come with the game and its DLC packs.

Our own Salt Lake City track (`geosetto_slc_blockout`) downloads from the `slc` GitHub Release. To ship a new build:

1. Upload it to the server: `node --env-file=tools/ac/.env tools/ac/sync.mjs upload tracks geosetto_slc_blockout`
2. Zip the track folder as `geosetto_slc_blockout.zip`, with the folder at the top of the zip and forward-slash paths.
3. Replace the release file. The link stays the same: `gh release upload slc geosetto_slc_blockout.zip --clobber`

## Configuration

| Variable | Where | What |
|---|---|---|
| `AC_PANEL_USER`, `AC_PANEL_PASSWORD` | Railway `bff`, `tools/ac/.env` | The panel account with the Write role. |
| `AC_SCHEDULE_TZ` | Railway `web` | The time zone for schedule days and times. |
| `AC_CONTENT_DIR` | `tools/ac/.env` | Your local `assettocorsa\content` folder, for uploads. |

`tools/ac/.env` is gitignored. Copy `tools/ac/.env.example` to start one.
