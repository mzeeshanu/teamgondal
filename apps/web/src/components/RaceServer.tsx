import Link from "next/link";
import { acServer, type AcServerStatus } from "@/lib/acServer";

/** Live card for Team Gondal's Assetto Corsa server, with one-click join through Content Manager. */
export function RaceServer({ status }: { status: AcServerStatus | null }) {
  const online = status !== null;
  const address = `${acServer.host}:${acServer.httpPort}`;

  return (
    <article className="grid gap-8 rounded-xl border border-line bg-panel p-6 md:grid-cols-[1.3fr_1fr] md:p-7">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-mono text-xs font-bold tracking-widest uppercase">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${online ? "bg-green-500 shadow-[0_0_10px] shadow-green-500" : "bg-muted"}`}
            aria-hidden="true"
          />
          <span className={online ? "text-green-400" : "text-muted"}>{online ? "Online now" : "Offline"}</span>
        </p>
        <h3 className="mt-3 font-display text-2xl leading-tight font-extrabold [font-stretch:110%]">
          {status?.name ?? "Team Gondal Assetto Corsa server"}
        </h3>
        {online ? (
          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Stat label="Drivers" value={`${status.players} / ${status.maxPlayers}`} />
            <Stat label="Session" value={status.session} />
            <Stat label="Track" value={status.track} wide />
            <Stat label="Cars" value={status.cars.join(", ")} wide />
          </dl>
        ) : (
          <p className="mt-4 text-muted">
            The server is between sessions. Race nights and open lobbies are called on Discord, so you know when it is up.
          </p>
        )}
      </div>

      <div className="flex flex-col justify-center gap-3">
        <a
          href={acServer.joinUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 rounded-md bg-racing px-6 py-3 font-bold text-ink hover:bg-yellow-300"
        >
          Join in Content Manager
        </a>
        <Link
          href={acServer.liveTimingUrl}
          className="inline-flex items-center justify-center rounded-md border border-line px-6 py-3 font-bold hover:border-cream"
        >
          Live timing and track map
        </Link>
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/races"
            className="inline-flex items-center justify-center rounded-md border border-line px-3 py-3 text-center text-sm font-bold hover:border-cream"
          >
            Schedule and mods
          </Link>
          <Link
            href="/race-control"
            className="inline-flex items-center justify-center rounded-md border border-line px-3 py-3 text-center text-sm font-bold hover:border-cream"
          >
            Race control
          </Link>
        </div>
        <p className="text-center text-sm text-muted">
          Or search <span className="font-mono font-semibold text-cream">{address}</span> in Content Manager
          {status?.passwordProtected ? ". Password on Discord." : "."}
        </p>
      </div>
    </article>
  );
}

function Stat({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="font-mono text-[11px] tracking-widest text-muted uppercase">{label}</dt>
      <dd className="mt-0.5 font-bold">{value}</dd>
    </div>
  );
}
