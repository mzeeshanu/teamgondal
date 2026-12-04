import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Live } from "@/sections/Live";

export const metadata: Metadata = {
  title: "Drive · Elite Automotive Club",
  description: "What's on Elite Automotive Club's Assetto Corsa server right now, who's driving, and what to install.",
};

export default async function Page() {
  // He changes the setup by hand: read it often.
  const page = await bff.page("live", "elite", 15);
  return <Live page={page} />;
}
