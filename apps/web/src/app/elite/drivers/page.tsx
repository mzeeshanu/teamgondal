import type { Metadata } from "next";
import { SectionPage } from "@/components/SectionPage";
import { DriverTable } from "@/components/LapBoard";
import { eliteStats } from "@/lib/elitePanel";

export const metadata: Metadata = {
  title: "Drivers · Elite Automotive Club",
  description: "Everyone who drives on Elite Automotive Club's Assetto Corsa server.",
};
export const revalidate = 60;

export default async function EliteDrivers() {
  const stats = await eliteStats();
  return (
    <SectionPage
      tab="elite"
      section="drivers"
      title="Drivers"
      lede="Everyone who has driven on their server, most time behind the wheel first."
    >
      {stats === null ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">The driver list can&apos;t be read right now.</p>
      ) : stats.drivers.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">Nobody has driven there yet.</p>
      ) : (
        <DriverTable drivers={stats.drivers} />
      )}
    </SectionPage>
  );
}
