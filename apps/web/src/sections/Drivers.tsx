import type { DriversPage } from "@tg/contracts";
import { DriverTable } from "@/components/LapBoard";
import { SectionPage } from "@/components/SectionPage";

/** Everyone who has driven on a tab's server. */
export function Drivers({ page }: { page: DriversPage }) {
  const { brand, drivers, tab } = page;
  const empty = "rounded-xl border border-dashed border-line p-8 text-muted";
  return (
    <SectionPage
      brand={brand}
      section="drivers"
      title="Drivers"
      lede={`Everyone who has driven on ${tab === "gondal" ? "our" : "their"} server, most time behind the wheel first.`}
    >
      {drivers === null ? (
        <p className={empty}>The driver list can&apos;t be read right now.</p>
      ) : drivers.length === 0 ? (
        <p className={empty}>
          Nobody has driven here yet.{" "}
          <a href={brand.joinUrl} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
            Be the first
          </a>
          .
        </p>
      ) : (
        <DriverTable drivers={drivers} />
      )}
    </SectionPage>
  );
}
