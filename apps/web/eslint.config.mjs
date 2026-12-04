import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Presentation only: data comes from the BFF (src/data/bff.ts), never from the API, the server
    // panels or Discord directly.
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/lib/*", "@tg/api-client", "@tg/api-client/*"], message: "The web app reads data through the BFF only (src/data/bff.ts)." },
          ],
        },
      ],
      "no-restricted-properties": [
        "error",
        { object: "process", property: "env", message: "Only src/data/bff.ts and src/site.ts read the environment." },
      ],
    },
  },
  {
    files: ["src/data/bff.ts", "src/site.ts"],
    rules: { "no-restricted-properties": "off" },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
