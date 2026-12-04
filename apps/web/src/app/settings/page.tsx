import type { Metadata } from "next";
import { PageHeading } from "@/components/Headings";
import { AppearanceSettings } from "./AppearanceSettings";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

export default function SettingsPage() {
  return (
    <div className="px-4 py-12 md:px-8 xl:px-12">
      <PageHeading kicker="Your settings" title="Settings" lede="Saved on this device. Once accounts arrive, they'll follow you between devices." />
      <section aria-labelledby="appearance" className="max-w-4xl rounded-xl border border-line bg-panel p-5 md:p-6">
        <h2 id="appearance" className="font-display text-xl font-extrabold">
          Appearance
        </h2>
        <p className="mt-1 text-sm text-muted">How you get around the site. Every page and every number stay the same.</p>
        <div className="mt-5">
          <AppearanceSettings />
        </div>
      </section>
    </div>
  );
}
