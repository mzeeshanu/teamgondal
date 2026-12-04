import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Drivers } from "@/sections/Drivers";

export const metadata: Metadata = {
  title: "Drivers · Elite Automotive Club",
  description: "Everyone who drives on Elite Automotive Club's Assetto Corsa server.",
};

export default async function Page() {
  const page = await bff.page("drivers", "elite");
  return <Drivers page={page} />;
}
