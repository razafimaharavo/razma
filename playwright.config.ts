import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3487",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "node tests/fixture.cjs",
    port: 3487,
    env: { SITE_URL: "http://127.0.0.1:3487", NODE_ENV: "test", AI_KEY: "" },
  },
});
