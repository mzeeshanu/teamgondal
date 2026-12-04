import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Races } from "@/sections/Races";

export const metadata: Metadata = {
  title: "Schedule",
  description:
    "What runs on the Team Gondal Assetto Corsa server this week, the cars and tracks you need for each race, and the event calendar.",
};

export default async function Page() {
  const page = await bff.page("races", "gondal", 120);
  return <Races page={page} />;
}
