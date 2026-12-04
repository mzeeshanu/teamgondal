import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Races } from "@/sections/Races";

export const metadata: Metadata = {
  title: "Schedule · Elite Automotive Club",
  description: "The race setups saved on Elite Automotive Club's Assetto Corsa server, and the cars and tracks to install for each.",
};

export default async function Page() {
  const page = await bff.page("races", "elite");
  return <Races page={page} />;
}
