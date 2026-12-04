import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { Live } from "@/sections/Live";

export const metadata: Metadata = {
  title: "Drive: live timing",
  description: "Live positions, lap times and track map from the Team Gondal Assetto Corsa server.",
};

export default async function Page() {
  const page = await bff.page("live", "gondal", 300);
  return <Live page={page} />;
}
