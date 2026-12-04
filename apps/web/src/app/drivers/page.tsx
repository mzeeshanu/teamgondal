import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Drivers } from "@/sections/Drivers";

export const metadata: Metadata = {
  title: "Drivers",
  description: "Everyone who drives on the Team Gondal Assetto Corsa server, most time behind the wheel first.",
};

export default async function Page() {
  const page = await bff.page("drivers", "gondal");
  return <Drivers page={page} />;
}
