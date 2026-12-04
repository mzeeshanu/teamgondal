import type { Metadata } from "next";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";
import { Live } from "@/sections/Live";

export const metadata: Metadata = {
  title: "Live timing",
  description: "Live positions, lap times and track map from the Team Gondal Assetto Corsa server.",
};
export const revalidate = 300;

export default async function Page() {
  const page = await bff.page("live", "gondal", 300);
  return page ? <Live page={page} /> : <Unavailable />;
}
