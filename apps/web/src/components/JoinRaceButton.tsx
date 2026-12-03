/**
 * Opens Content Manager straight into a server: a checkered flag, a live dot while it's up,
 * and the track and drivers on it now.
 */
export function JoinRaceButton({
  href,
  live,
}: {
  href: string;
  /** What's on now; null when the server is off. Leave out where the page doesn't read the server. */
  live?: { track: string; players: number; maxPlayers: number } | null;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Opens Content Manager and joins the server"
      className={`group inline-flex items-center gap-3 rounded-md border bg-ink/60 py-2 pr-5 pl-3 backdrop-blur transition ${
        live ? "border-green-500/60 hover:border-green-400 hover:bg-green-500/10" : "border-line hover:border-cream"
      }`}
    >
      <span
        className="grid h-8 w-8 shrink-0 place-items-center rounded bg-[conic-gradient(#f3f0e8_25%,#0c0d0f_0_50%,#f3f0e8_0_75%,#0c0d0f_0)] bg-[length:10px_10px] ring-1 ring-line"
        aria-hidden="true"
      />
      <span className="min-w-0 text-left leading-tight">
        <span className="flex items-center gap-2 font-bold">
          Join the race
          {live && (
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
            </span>
          )}
        </span>
        <span className="block truncate font-mono text-[11px] tracking-wider text-muted uppercase">
          {live ? `${live.track} · ${live.players}/${live.maxPlayers}` : live === null ? "Server is off" : "Opens Content Manager"}
        </span>
      </span>
      <span className="text-muted transition group-hover:translate-x-0.5 group-hover:text-cream" aria-hidden="true">
        →
      </span>
    </a>
  );
}
