import type { RaceEvent } from "@tg/contracts";

const dateFormat = (zone: string) =>
  new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: zone,
  });

export function EventCard({ event, zone }: { event: RaceEvent; zone: string }) {
  return (
    <article className="rounded-xl border border-line bg-panel p-5">
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-racing">{event.game}</p>
      <h3 className="font-display mt-1 text-lg leading-tight font-extrabold [font-stretch:110%]">{event.title}</h3>
      <p className="mt-1 text-muted">
        {event.track}
        {event.carClass ? ` · ${event.carClass}` : ""}
      </p>
      <p className="mt-3 font-mono text-sm font-semibold">
        <time dateTime={event.startsAt}>{dateFormat(zone).format(new Date(event.startsAt))}</time>
      </p>
      {event.description && <p className="mt-3 text-sm text-muted">{event.description}</p>}
    </article>
  );
}
