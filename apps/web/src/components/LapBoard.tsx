import { lapTime, type PanelDriver, type TrackRecords } from "@/lib/panelStats";

const day = (at: string) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** Best laps by track: one card per track, fastest first. */
export function LapBoard({ records, limit = 10 }: { records: TrackRecords[]; limit?: number }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {records.map((g) => (
        <div key={g.track} className="overflow-hidden rounded-xl border border-line bg-panel">
          <h3 className="font-display border-b border-line px-5 py-3 text-base font-extrabold [font-stretch:110%]">{g.track}</h3>
          <ol>
            {g.records.slice(0, limit).map((r, i) => (
              <li
                key={`${r.name}-${r.car}-${r.ms}`}
                className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-5 py-2.5 text-sm last:border-b-0"
              >
                <span className={`font-mono ${i === 0 ? "text-racing" : "text-muted"}`}>P{i + 1}</span>
                <span className="min-w-0">
                  <span className="font-semibold">{r.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {r.car} · {day(r.at)}
                  </span>
                </span>
                <span className={`font-mono font-bold ${i === 0 ? "text-racing" : ""}`}>{lapTime(r.ms)}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

const hours = (s: number) => (s >= 3600 ? `${(s / 3600).toFixed(1)} h` : `${Math.round(s / 60)} min`);

/** Everyone who has driven on a server, most time behind the wheel first. */
export function DriverTable({ drivers }: { drivers: PanelDriver[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-panel">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left font-mono text-[11px] tracking-widest text-muted uppercase">
            <th className="px-4 py-3 font-normal">#</th>
            <th className="px-4 py-3 font-normal">Driver</th>
            <th className="px-4 py-3 text-right font-normal">Driving</th>
            <th className="px-4 py-3 text-right font-normal">Distance</th>
            <th className="px-4 py-3 text-right font-normal">Laps</th>
            <th className="hidden px-4 py-3 font-normal md:table-cell">Favourite car</th>
            <th className="hidden px-4 py-3 font-normal sm:table-cell">Last seen</th>
          </tr>
        </thead>
        <tbody>
          {drivers.map((d, i) => (
            <tr key={d.name} className="border-b border-line last:border-b-0">
              <td className={`px-4 py-3 font-mono ${i === 0 ? "text-racing" : "text-muted"}`}>{i + 1}</td>
              <td className="px-4 py-3 font-semibold">
                {d.name}
                {d.nation && <span className="ml-2 font-mono text-[11px] text-muted">{d.nation}</span>}
              </td>
              <td className="px-4 py-3 text-right font-mono">{hours(d.driving)}</td>
              <td className="px-4 py-3 text-right font-mono">{Math.round(d.km).toLocaleString("en-US")} km</td>
              <td className="px-4 py-3 text-right font-mono">{d.laps}</td>
              <td className="hidden max-w-[16rem] truncate px-4 py-3 text-muted md:table-cell">{d.favCar || "—"}</td>
              <td className="hidden px-4 py-3 whitespace-nowrap text-muted sm:table-cell">{day(d.lastSeen)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
