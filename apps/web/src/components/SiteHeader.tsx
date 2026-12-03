import { BrandSwitch } from "./BrandSwitch";
import { HeaderJoin } from "./HeaderJoin";
import { MainNav } from "./MainNav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4">
        <BrandSwitch />
        <HeaderJoin />
        <MainNav />
      </div>
    </header>
  );
}
