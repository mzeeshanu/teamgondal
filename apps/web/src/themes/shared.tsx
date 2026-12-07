"use client";
/* eslint-disable @next/next/no-img-element */
// Pieces every theme frame uses. They show the same model (ShellModel); only the layout differs.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SectionKey, ShellModel, Tab, TabNav } from "@tg/contracts";
import { samePageOn, sectionHref, sectionOf, tabHome, tabOf, tabs } from "@tg/contracts/routes";
import { ApexG } from "@/components/ApexG";
import { ThemeButton, ThemeIcon } from "./ThemeButton";

export function useNav(shell: ShellModel) {
  const path = usePathname();
  const tab = tabOf(path);
  return { path, tab, nav: shell.tabs[tab], active: sectionOf(path), isHome: path === tabHome(tab) };
}

/** A tab's mark: the Apex G for ours, the friend's avatar for theirs. */
export function TabMark({ nav, size = 24 }: { nav: TabNav; size?: number }) {
  return nav.brand.key === "gondal" ? (
    <ApexG size={size} />
  ) : (
    <img src={nav.brand.avatar} alt="" width={size} height={size} className="shrink-0 rounded-full border border-line bg-white object-cover" />
  );
}

/** Links to the same page on each tab; a tab with its own site opens that instead. */
export function TabSwitch({
  shell,
  path,
  here,
  render,
}: {
  shell: ShellModel;
  path: string;
  here: Tab;
  render: (nav: TabNav, current: boolean) => React.ReactNode;
}) {
  return (
    <>
      {tabs.map((t) => {
        const nav = shell.tabs[t];
        const current = t === here;
        const body = render(nav, current);
        return nav.external ? (
          <a key={t} href={nav.href} target="_blank" rel="noopener noreferrer" title={nav.brand.name}>
            {body}
          </a>
        ) : (
          <Link key={t} href={samePageOn(path, t)} aria-current={current ? "page" : undefined} title={nav.brand.name}>
            {body}
          </Link>
        );
      })}
    </>
  );
}

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function SectionIcon({ k, className = "h-5 w-5" }: { k: SectionKey | "home"; className?: string }) {
  switch (k) {
    case "leaderboard":
      return (
        <svg {...iconProps} className={className}>
          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
        </svg>
      );
    case "races":
      return (
        <svg {...iconProps} className={className}>
          <path d="M4 22V3" />
          <path d="M4 3h16v11H4" />
          <path d="M4 3h4v3.67H4zM12 3h4v3.67h-4zM8 6.67h4v3.66H8zM16 6.67h4v3.66h-4zM4 10.33h4V14H4zM12 10.33h4V14h-4z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "live":
      return (
        <svg {...iconProps} className={className}>
          <path d="M3 12h4l3-8 4 16 3-8h4" />
        </svg>
      );
    case "drivers":
      return (
        <svg {...iconProps} className={className}>
          <path d="M4 15a8 8 0 0 1 16 0v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
          <path d="M4 13h9l3 3" />
        </svg>
      );
    case "about":
      return (
        <svg {...iconProps} className={className}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v6M12 7.5v.01" />
        </svg>
      );
    default:
      return (
        <svg {...iconProps} className={className}>
          <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        </svg>
      );
  }
}

const tool = "inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-md border px-2.5 text-sm font-semibold transition";

/**
 * The tools every theme puts at the top: socials, race control and the theme picker. Race control is ours
 * only (struck through elsewhere); a theme that has it in its own menu leaves it out here. "glass" sits over
 * the track clips. The theme picker always shows, at every screen size, in every theme.
 */
export function Tools({
  nav,
  path,
  labels = true,
  raceControl = true,
  glass = false,
}: {
  nav: TabNav;
  path: string;
  labels?: boolean;
  raceControl?: boolean;
  glass?: boolean;
}) {
  const toolOn = `${tool} border-cream/25 text-cream hover:border-racing hover:text-racing ${glass ? "bg-ink/60 backdrop-blur" : "bg-panel"}`;
  const socials = `${sectionHref(nav.brand.key, "about")}#socials`;
  const rc = nav.raceControl;
  const rcCurrent = path === rc.href;
  const label = (text: string) => labels && <span className="hidden whitespace-nowrap lg:inline">{text}</span>;
  return (
    <div className="flex items-center gap-1.5">
      <Link href={socials} title="Crew & socials" aria-label="Crew & socials" className={toolOn}>
        <svg {...iconProps} className="h-5 w-5">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
        </svg>
        {label("Socials")}
      </Link>
      {!raceControl ? null : rc.enabled ? (
        <Link
          href={rc.href}
          title="Race control"
          aria-label="Race control"
          aria-current={rcCurrent ? "page" : undefined}
          className={rcCurrent ? `${tool} border-racing bg-racing text-ink` : toolOn}
        >
          <SectionIcon k="races" />
          {label("Race control")}
        </Link>
      ) : (
        <span
          title={`Race control is for our own server only`}
          aria-label="Race control (not available here)"
          aria-disabled="true"
          className={`${tool} cursor-not-allowed border-line bg-panel text-muted`}
        >
          <span className="relative grid place-items-center">
            <SectionIcon k="races" />
            <span className="absolute h-0.5 w-7 rotate-45 rounded bg-racing" aria-hidden="true" />
          </span>
          {labels && <span className="hidden whitespace-nowrap line-through decoration-racing decoration-2 lg:inline">Race control</span>}
        </span>
      )}
      <ThemeButton className={toolOn}>
        <ThemeIcon />
        {labels && <span className="hidden whitespace-nowrap sm:inline">Theme</span>}
      </ThemeButton>
    </div>
  );
}

/** Green when the server is up, grey when it's off. */
export function LiveDot({ on }: { on: boolean }) {
  return on ? (
    <span className="relative flex h-2 w-2" aria-hidden="true">
      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
    </span>
  ) : (
    <span className="h-2 w-2 rounded-full bg-muted" aria-hidden="true" />
  );
}
