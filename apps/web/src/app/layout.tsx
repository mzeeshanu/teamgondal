import type { Metadata, Viewport } from "next";
import "./globals.css";
import { bff } from "@/data/bff";
import { site } from "@/site";
import { Frame } from "@/themes/Frame";
import { ThemeScript } from "@/themes/ThemeScript";

export async function generateMetadata(): Promise<Metadata> {
  const shell = await bff.shell().catch(() => null);
  const info = shell?.site;
  const name = info?.name ?? site.name;
  return {
    metadataBase: new URL(site.url),
    title: { default: info?.tagline ? `${name} | ${info.tagline}` : name, template: `%s | ${name}` },
    description: info?.description,
    openGraph: { title: name, description: info?.description, url: site.url, siteName: name },
  };
}

// Also colours the side bar of link embeds in Discord.
export const viewport: Viewport = { themeColor: "#ffd100" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const shell = await bff.shell();
  return (
    // data-theme is set before paint by ThemeScript, so the server's markup differs from the browser's.
    <html lang="en" data-theme="auto" suppressHydrationWarning>
      <head>
        <ThemeScript />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,700..900&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700&display=swap"
        />
      </head>
      <body className="min-h-screen">
        <Frame shell={shell}>{children}</Frame>
      </body>
    </html>
  );
}
