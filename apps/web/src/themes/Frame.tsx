import Link from "next/link";
import type { ShellModel } from "@tg/contracts";
import { ApexG } from "@/components/ApexG";
import { SiteFooter } from "@/components/SiteFooter";
import { site } from "@/site";
import { DockShell } from "./dock/DockShell";
import { ThemeDialog } from "./ThemeDialog";
import { ThemeIntro } from "./ThemeIntro";
import { TowerShell } from "./tower/TowerShell";

/**
 * The site frame. Both themes are rendered and CSS shows the one html[data-theme] picks (Auto:
 * tower on wide screens, dock below 1024px), so pages stay static and nothing flashes.
 */
export function Frame({ shell, children }: { shell: ShellModel | null; children: React.ReactNode }) {
  if (!shell) {
    return (
      <>
        <header className="flex h-14 items-center border-b border-line px-4 md:px-8 xl:px-12">
          <Link href="/" className="flex items-center gap-3">
            <ApexG size={28} />
            <span className="font-display text-lg font-black">{site.name}</span>
          </Link>
        </header>
        <main>{children}</main>
      </>
    );
  }
  return (
    <>
      <TowerShell shell={shell} />
      <DockShell shell={shell} />
      <div className="frame-main">
        <main>{children}</main>
        <SiteFooter shell={shell} />
      </div>
      <ThemeDialog />
      <ThemeIntro />
    </>
  );
}
