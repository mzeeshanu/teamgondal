import Link from "next/link";

/** Heading at the top of an inner page: a ticked kicker, a wide caps title and an optional line under it. */
export function PageHeading({
  kicker,
  title,
  accent,
  lede,
  children,
}: {
  kicker: string;
  title: string;
  /** Words after the title, shown in yellow. */
  accent?: string;
  lede?: React.ReactNode;
  /** Shown on the right, such as a button. */
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div className="min-w-0">
        <p className="kicker">{kicker}</p>
        <h1 className="font-display mt-3 text-4xl leading-[0.95] font-black md:text-5xl">
          {title}
          {accent && <span className="text-racing"> {accent}</span>}
        </h1>
        {lede && <p className="mt-4 max-w-2xl text-muted">{lede}</p>}
      </div>
      {children}
    </div>
  );
}

/** A numbered section of the home page, opened by a hairline with a yellow tick. */
export function Chapter({
  id,
  num,
  label,
  title,
  action,
  children,
}: {
  id?: string;
  num: string;
  label: string;
  title: string;
  action?: { href: string; label: string; external?: boolean };
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="mx-auto max-w-6xl scroll-mt-28 px-4">
      <div className="tick-rule grid gap-3 pt-8 pb-16 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-8">
        <div>
          <p className="font-display text-4xl leading-none font-black text-racing md:text-5xl">{num}</p>
          <p className="mt-2 font-mono text-[11px] tracking-[0.16em] text-muted uppercase">{label}</p>
        </div>
        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <h2 className="font-display text-3xl leading-[0.95] font-black md:text-4xl">{title}</h2>
            {action &&
              (action.external ? (
                <a
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-racing hover:underline"
                >
                  {action.label} →
                </a>
              ) : (
                <Link href={action.href} className="text-sm font-semibold text-racing hover:underline">
                  {action.label} →
                </Link>
              ))}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}
