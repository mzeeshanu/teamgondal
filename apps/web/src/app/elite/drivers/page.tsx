import type { Metadata } from "next";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";
import { Drivers } from "@/sections/Drivers";

export const metadata: Metadata = {
  title: "Drivers · Elite Automotive Club",
  description: "Everyone who drives on Elite Automotive Club's Assetto Corsa server.",
};
export const revalidate = 60;

export default async function Page() {
  const page = await bff.page("drivers", "elite");
  return page ? <Drivers page={page} /> : <Unavailable />;
}
