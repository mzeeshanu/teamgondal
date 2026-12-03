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
