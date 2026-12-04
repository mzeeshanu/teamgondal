import Link from "next/link";
import type { ShellModel, SocialLink } from "@tg/contracts";
import { ApexG } from "./ApexG";
import { PlatformIcon, platformHover } from "./PlatformIcon";

export function SiteFooter({ shell }: { shell: ShellModel }) {
  const { site, tabs } = shell;
  const creator = site.socials.find((s) => s.platform === "web");
  const follow: SocialLink[] = [
    { platform: "discord", href: "/discord", label: "Discord" },
    ...site.socials.filter((s) => s.platform !== "web" && s.platform !== "discord"),
  ];
  return (
    <footer className="mt-24">
      <div className="px-4 md:px-8 xl:px-12">
        <div className="tick-rule" />
        <div className="flex flex-wrap items-center justify-between gap-6 py-8 text-sm text-muted">
          <div className="flex items-center gap-3">
            <ApexG size={28} />
            <p>
              © {new Date().getFullYear()} {site.name}.
              {creator && (
                <>
                  {" "}
                  A{" "}
                  <a href={creator.href} className="text-cream hover:text-racing">
                    techyGondal
                  </a>{" "}
                  community.
                </>
              )}
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs tracking-wider uppercase">
            {tabs.gondal.sections.map((s) => (
              <Link key={s.key} href={s.href} className="hover:text-cream">
                {s.label}
              </Link>
            ))}
            <Link href={tabs.gondal.raceControl.href} className="text-muted/70 hover:text-cream">
              ⚙ Race control
            </Link>
            <Link href="/settings" className="text-muted/70 hover:text-cream">
              Appearance
            </Link>
          </nav>
          <ul className="flex flex-wrap gap-2">
            {follow.map((f) => (
              <li key={f.href}>
                <a
                  href={f.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={f.label}
                  title={f.label}
                  className={`grid h-9 w-9 place-items-center rounded-full border border-line transition ${platformHover[f.platform]}`}
                >
                  <PlatformIcon name={f.platform} className="h-4 w-4" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
