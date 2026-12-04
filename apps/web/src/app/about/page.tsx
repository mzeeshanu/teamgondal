import type { Metadata } from "next";
import { bff } from "@/data/bff";
import { About } from "@/sections/About";

export const metadata: Metadata = {
  title: "About",
  description: "Team Gondal: the crew and where to follow them, our Discord servers, videos, what we race and how to join.",
};

export default async function Page() {
  const page = await bff.page("about", "gondal");
  return <About page={page} />;
}
