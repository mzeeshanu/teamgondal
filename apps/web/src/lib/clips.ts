// Short muted clips that play behind the home page title, in this order.
// Files live in public/clips: <name>.mp4 (1600 wide), <name>-m.mp4 (960 wide, phones), <name>.jpg (poster).

export type HeroClip = { name: string; credit: string; title: string; video: string };

export const heroClips: HeroClip[] = [
  { name: "neon", credit: "Elite Automotive Club", title: "Code Red", video: "lDl1gABi2Bk" },
  { name: "chase", credit: "techyGondal", title: "Dodge Chargers high speed run", video: "3GHDCo5bqnk" },
  { name: "nsx", credit: "Elite Automotive Club", title: "Honda NSX, French Alps", video: "ibGM4G9xGK4" },
  { name: "f1-tunnel", credit: "techyGondal", title: "F1 traffic run on SRP", video: "alp4DWTnvw8" },
  { name: "tunnel", credit: "Elite Automotive Club", title: "Code Red", video: "lDl1gABi2Bk" },
];
