import type { Metadata } from "next";
import { SectionPage } from "@/components/SectionPage";
import { DriverTable } from "@/components/LapBoard";
import { acServer } from "@/lib/acServer";
import { publicStats } from "@/lib/races";

export const metadata: Metadata = {
  title: "Drivers",
  description: "Everyone who drives on the Team Gondal Assetto Corsa server, most time behind the wheel first.",
};
export const revalidate = 60;

export default async function DriversPage() {
  const stats = await publicStats();
  return (
    <SectionPage
      tab="gondal"
      section="drivers"
      title="Drivers"
      lede="Everyone who has driven on our server, most time behind the wheel first."
    >
      {stats === null ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">The driver list can&apos;t be read right now.</p>
      ) : stats.drivers.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-8 text-muted">
          Nobody has driven here yet.{" "}
          <a href={acServer.joinUrl} target="_blank" rel="noopener noreferrer" className="text-racing hover:underline">
            Be the first
          </a>
          .
        </p>
      ) : (
        <DriverTable drivers={stats.drivers} />
      )}
    </SectionPage>
  );
}
