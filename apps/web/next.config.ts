import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Shared view-model types and routes, shipped as TypeScript source.
  transpilePackages: ["@tg/contracts"],
  // Pages folded into the five sections; old links still land in the right place.
  async redirects() {
    return [
      { source: "/events", destination: "/races#events", permanent: true },
      { source: "/crew", destination: "/about#socials", permanent: true },
      { source: "/join", destination: "/about#join", permanent: true },
    ];
  },
};

export default nextConfig;
