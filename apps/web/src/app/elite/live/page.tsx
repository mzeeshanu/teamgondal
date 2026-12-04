import type { Metadata } from "next";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";
import { Live } from "@/sections/Live";

export const metadata: Metadata = {
  title: "Live · Elite Automotive Club",
  description: "What's on Elite Automotive Club's Assetto Corsa server right now, who's driving, and what to install.",
};
// He changes the setup by hand: read it fresh.
export const revalidate = 15;

export default async function Page() {
  const page = await bff.page("live", "elite", 15);
  return page ? <Live page={page} /> : <Unavailable />;
}
