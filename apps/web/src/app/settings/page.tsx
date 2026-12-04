import type { Metadata } from "next";
import { PageHeading } from "@/components/Headings";
import { AppearanceSettings } from "./AppearanceSettings";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <div className="px-4 py-12 md:px-8 xl:px-12">
      <PageHeading kicker="Your settings" title="Settings" lede="Make the site yours. Saved on this device; once accounts arrive, it will follow you between devices." />
      <AppearanceSettings />
    </div>
  );
}
