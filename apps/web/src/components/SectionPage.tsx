/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ApexG } from "./ApexG";
import { JoinRaceButton } from "./JoinRaceButton";
import { PlatformIcon } from "./PlatformIcon";
import type { Brand, SectionKey, TabNav } from "@tg/contracts";
import { sectionHref, sections, tabHome } from "@tg/contracts/routes";
import { bff } from "@/data/bff";

/**
 * Every section page on both tabs: the same band (tab, section number, title, the same page on the other
 * tab), then the page, then the join box and links to the previous and next sections.
 */
export async function SectionPage({
  brand,
  section,
  title,
  accent,
  lede,
  action,
  children,
}: {
  /** The tab this page is on, from the page's view model. */
  brand: Brand;
  section: SectionKey;
  title: string;
  /** Words after the title, in yellow. */
  accent?: string;
  lede?: React.ReactNode;
  /** A button beside the title, such as "Set a lap time". */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const tab = brand.key;
  const shell = await bff.shell();
  const discord = tab === "gondal" ? "/discord" : brand.discordUrl;
  const i = sections.findIndex((s) => s.key === section);
  const home = { href: tabHome(tab), label: "Home" };
  const prev = i > 0 ? { href: sectionHref(tab, sections[i - 1].key), label: sections[i - 1].label } : home;
  const next = i < sections.length - 1 ? { href: sectionHref(tab, sections[i + 1].key), label: sections[i + 1].label } : home;


  return (
    <>
      <section
        className="border-b border-line bg-ink bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(90deg,rgba(12,13,15,.96) 0%,rgba(12,13,15,.82) 55%,rgba(12,13,15,.6) 100%)${brand.poster ? `,url(/clips/${brand.poster}.jpg)` : ""}`,
        }}
      >
        <div className={`flex flex-wrap items-end justify-between gap-6 px-4 md:px-8 xl:px-12 pt-10 pb-9`}>
          <div className="min-w-0 flex-[1_1_26rem]">
            <p className="font-mono text-xs tracking-[0.14em] text-muted uppercase">
              <Link href={home.href} className="hover:text-cream">
                {brand.name}
              </Link>{" "}
              <span className="text-racing">/</span> {String(i + 1).padStart(2, "0")} of {String(sections.length).padStart(2, "0")}
            </p>
            <h1 className="font-display mt-3 text-4xl leading-[0.95] font-black md:text-6xl">
              {title}
              {accent && <span className="text-racing">{accent}</span>}
            </h1>
            {lede && <p className="mt-4 max-w-2xl text-cream/80">{lede}</p>}
          </div>
          <div className="flex flex-wrap items-end gap-4">
            {action}
            {shell && <SamePageOn here={tab} section={section} tabs={shell.tabs} />}
          </div>
        </div>
      </section>

      <div className={`px-4 md:px-8 xl:px-12 pt-10`}>
        {children}

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-panel p-5 md:p-6">
          <div>
            <p className="text-lg font-bold">Race with {brand.short}</p>
            <p className="mt-1 text-sm text-muted">Race nights get called on Discord. The race button opens Content Manager.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={discord}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-racing px-5 py-3 font-bold text-ink hover:brightness-110"
            >
              <PlatformIcon name="discord" /> Join the Discord
            </a>
            <JoinRaceButton href={brand.joinUrl} />
          </div>
        </div>

        <nav aria-label="Sections" className="mt-6 grid gap-4 sm:grid-cols-2">
          <Link href={prev.href} className="group rounded-xl border border-line p-4 hover:border-racing">
            <span className="font-mono text-[11px] tracking-widest text-muted uppercase">← Previous</span>
            <span className="font-display mt-1 block text-lg font-extrabold group-hover:text-racing">{prev.label}</span>
          </Link>
          <Link href={next.href} className="group rounded-xl border border-line p-4 text-right hover:border-racing">
            <span className="font-mono text-[11px] tracking-widest text-muted uppercase">Next →</span>
            <span className="font-display mt-1 block text-lg font-extrabold group-hover:text-racing">{next.label}</span>
          </Link>
        </nav>
      </div>
    </>
  );
}

/** Two-way switch to this section on the other tab. */
function SamePageOn({ here, section, tabs }: { here: Brand["key"]; section: SectionKey; tabs: { gondal: TabNav; elite: TabNav } }) {
  const elite = tabs.elite;
  const item = "inline-flex h-10 items-center gap-2 rounded px-3 text-sm font-semibold whitespace-nowrap";
  const on = `${item} bg-racing text-ink`;
  const off = `${item} text-cream hover:text-racing`;
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-[11px] tracking-widest text-muted uppercase">Same page on</span>
      <div className="flex rounded-md border border-line bg-ink/70 p-1 backdrop-blur">
        <Link href={sectionHref("gondal", section)} aria-current={here === "gondal" ? "page" : undefined} className={here === "gondal" ? on : off}>
          <ApexG size={16} /> {tabs.gondal.brand.name}
        </Link>
        {elite.external ? (
          <a href={elite.href} target="_blank" rel="noopener noreferrer" className={off}>
            <img src={elite.brand.avatar} alt="" className="h-[18px] w-[18px] rounded-full bg-white object-cover" /> {elite.brand.short}
          </a>
        ) : (
          <Link href={sectionHref("elite", section)} aria-current={here === "elite" ? "page" : undefined} className={here === "elite" ? on : off}>
            <img src={elite.brand.avatar} alt="" className="h-[18px] w-[18px] rounded-full bg-white object-cover" /> {elite.brand.short}
          </Link>
        )}
      </div>
    </div>
  );
}
