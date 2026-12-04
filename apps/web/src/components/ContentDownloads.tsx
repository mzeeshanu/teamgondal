import type { ContentItem } from "@tg/contracts";

/**
 * What a driver needs installed: Kunos content is in the game, mods get a download link or a
 * pointer to ask on Discord.
 */
export function ContentDownloads({ items, askUrl }: { items: ContentItem[]; askUrl: string }) {
  const unique = items.filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i);
  const mods = unique.filter((c) => c.source.kind === "mod");
  if (mods.length === 0) {
    return <p className="text-sm text-green-400">All Kunos content: comes with Assetto Corsa and its DLC packs.</p>;
  }
  const kunos = unique.length - mods.length;
  return (
    <>
      <ul className="space-y-1.5 text-sm">
        {mods.map((m) => {
          const src = m.source.kind === "mod" ? m.source : null;
          return (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
              <span className="min-w-0">
                <span className="font-mono text-[11px] tracking-widest text-muted uppercase">{m.type} mod</span>{" "}
                <span className="font-semibold">{m.name}</span>
                {src?.by && <span className="text-muted"> by {src.by}</span>}
              </span>
              {src?.url ? (
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-racing px-3 py-1 text-xs font-bold text-ink hover:brightness-110"
                >
                  Download
                </a>
              ) : (
                <a href={askUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-racing hover:underline">
                  Ask on Discord
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {kunos > 0 && (
        <p className="mt-2 text-xs text-muted">
          Plus {kunos} Kunos {kunos === 1 ? "item" : "items"} that come with the game.
        </p>
      )}
    </>
  );
}
