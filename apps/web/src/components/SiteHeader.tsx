import Link from "next/link";
import { ApexG } from "./ApexG";
import { MainNav } from "./MainNav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4">
        <Link href="/" className="flex h-14 items-center gap-2.5 sm:h-16 sm:gap-3">
          <ApexG size={28} />
          <span className="font-display text-base font-black sm:text-lg">
            Team <span className="text-racing">Gondal</span>
          </span>
        </Link>
        <Link
          href="/join"
          className="rounded-md bg-racing px-3.5 py-2 text-sm font-bold text-ink hover:bg-yellow-300 sm:px-4 lg:order-last"
        >
          <span className="sm:hidden">Join</span>
          <span className="hidden sm:inline">Join the team</span>
        </Link>
        <MainNav />
      </div>
    </header>
  );
}
