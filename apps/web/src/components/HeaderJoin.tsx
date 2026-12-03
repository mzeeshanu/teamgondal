"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { sectionHref, tabOf } from "@/lib/sections";

const iconProps = {
  viewBox: "0 0 24 24",
  className: "h-5 w-5",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const tools = [
  {
    // Filled in per tab: the socials on that tab's About page.
    href: "socials",
    label: "Crew & socials",
    short: "Socials",
    // Share nodes: where to follow the crew.
    icon: (
      <svg {...iconProps}>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
      </svg>
    ),
  },
  {
    href: "/race-control",
    label: "Race control",
    short: "Race control",
    // A checkered flag: set up the races.
    icon: (
      <svg {...iconProps}>
        <path d="M4 22V3" />
        <path d="M4 3h16v11H4" />
        <path d="M4 3h4v3.67H4zM12 3h4v3.67h-4zM8 6.67h4v3.66H8zM16 6.67h4v3.66h-4zM4 10.33h4V14H4zM12 10.33h4V14h-4z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
];

/**
 * The header's right side, the same on both tabs: the crew's socials and race control (the server's
 * settings). Race control is ours only, so on Elite's pages it shows struck through.
 */
export function HeaderJoin() {
  const path = usePathname();
  const tab = tabOf(path);
  const onElite = tab === "elite";
  return (
    <div className="flex items-center gap-1.5">
      {tools.map((t) => {
        const off = onElite && t.href === "/race-control";
        if (off) {
          return (
            <span
              key={t.href}
              title="Race control is for the Team Gondal server only"
              aria-label="Race control (not available for Elite's server)"
              aria-disabled="true"
              className="relative inline-flex h-10 min-w-10 cursor-not-allowed items-center justify-center gap-2 rounded-md border border-line bg-panel px-2.5 text-sm font-semibold text-muted"
            >
              <span className="relative grid place-items-center">
                {t.icon}
                <span className="absolute h-0.5 w-7 rotate-45 rounded bg-racing" aria-hidden="true" />
              </span>
              <span className="hidden line-through decoration-racing decoration-2 sm:inline">{t.short}</span>
            </span>
          );
        }
        const href = t.href === "socials" ? `${sectionHref(tab, "about")}#socials` : t.href;
        const current = path === href || path.startsWith(`${href}/`);
        return (
          <Link
            key={t.href}
            href={href}
            title={t.label}
            aria-label={t.label}
            aria-current={current ? "page" : undefined}
            className={`inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-md border px-2.5 text-sm font-semibold transition ${
              current
                ? "border-racing bg-racing text-ink"
                : "border-cream/25 bg-panel text-cream hover:border-racing hover:text-racing"
            }`}
          >
            {t.icon}
            <span className="hidden sm:inline">{t.short}</span>
          </Link>
        );
      })}
    </div>
  );
}
