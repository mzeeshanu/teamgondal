import type { Metadata } from "next";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";
import { Races } from "@/sections/Races";

export const metadata: Metadata = {
  title: "Races · Elite Automotive Club",
  description: "The race setups saved on Elite Automotive Club's Assetto Corsa server, and the cars and tracks to install for each.",
};
export const revalidate = 60;

export default async function Page() {
  const page = await bff.page("races", "elite");
  return page ? <Races page={page} /> : <Unavailable />;
}
