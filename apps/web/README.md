# Team Gondal web

The presentation tier of teamgondal.com: pages, the two themes and UI copy. Data comes from the BFF only (`src/data/bff.ts`). See the [root README](../../README.md) and [architecture](../../docs/ARCHITECTURE.md).

```bash
npm install                                   # at the repo root
BFF_URL=http://localhost:4100 npm run dev:web # from the repo root
```

| Folder | What |
| --- | --- |
| `src/app` | Routes. Each page fetches its view model and hands it to a section template. |
| `src/sections` | Section templates shared by both tabs |
| `src/components` | Building blocks |
| `src/themes` | Timing tower, steering dock, the picker and the no-flash script |
| `src/data/bff.ts` | The only data source |
