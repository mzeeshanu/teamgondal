import Link from "next/link";
import { ApexG } from "./ApexG";
import { PlatformIcon, platformHover } from "./PlatformIcon";
import type { Platform } from "@/lib/crew";
import { site } from "@/lib/site";

const follow: { platform: Platform; href: string; label: string }[] = [
  { platform: "discord", href: "/discord", label: "Discord" },
  { platform: "youtube", href: site.links.youtube, label: "YouTube" },
  { platform: "instagram", href: site.links.instagram, label: "Instagram" },
  { platform: "tiktok", href: site.links.tiktok, label: "TikTok" },
];

export function SiteFooter() {
  return (
    <footer className="mt-24">
      <div className="mx-auto max-w-6xl px-4">
        <div className="tick-rule" />
        <div className="flex flex-wrap items-center justify-between gap-6 py-8 text-sm text-muted">
          <div className="flex items-center gap-3">
            <ApexG size={28} />
            <p>
              © {new Date().getFullYear()} Team Gondal. A{" "}
              <a href={site.links.creator} className="text-cream hover:text-racing">
                techyGondal
              </a>{" "}
              community.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs uppercase tracking-wider">
            {site.nav.map((item) => (
              <Link key={item.href} href={item.href} className="hover:text-cream">
                {item.label}
              </Link>
            ))}
            <Link href="/events" className="hover:text-cream">
              Events
            </Link>
            <Link href="/crew" className="hover:text-cream">
              Crew &amp; socials
            </Link>
            <Link href="/join" className="hover:text-cream">
              Join
            </Link>
            <Link href="/race-control" className="text-muted/70 hover:text-cream">
              ⚙ Race control
            </Link>
          </nav>
          <ul className="flex flex-wrap gap-2">
            {follow.map((f) => (
              <li key={f.platform}>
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
