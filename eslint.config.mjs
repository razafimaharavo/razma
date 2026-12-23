import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";
const config = [
  ...next,
  ...ts,
  {
    ignores: [
      "release/**",
      "dist/**",
      "out/**",
      ".next/**",
      "next-env.d.ts",
      "test-results/**",
    ],
  },
  {
    files: ["*.js", "tests/*.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
];
export default config;
