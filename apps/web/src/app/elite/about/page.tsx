import type { Metadata } from "next";
import { Unavailable } from "@/components/Unavailable";
import { bff } from "@/data/bff";
import { About } from "@/sections/About";

export const metadata: Metadata = {
  title: "About · Elite Automotive Club",
  description: "Elite Automotive Club: cinematic Assetto Corsa runs, car meets and the Techy Gondal Convoy series.",
};
export const revalidate = 300;

export default async function Page() {
  const page = await bff.page("about", "elite", 300);
  return page ? <About page={page} /> : <Unavailable />;
}
