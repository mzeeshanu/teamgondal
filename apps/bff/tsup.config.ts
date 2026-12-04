import { defineConfig } from "tsup";

// One file to run with node. The workspace packages are TypeScript source, so they are bundled in.
export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm"],
  platform: "node",
  target: "node22",
  clean: true,
  sourcemap: true,
  noExternal: [/^@tg\//],
});
