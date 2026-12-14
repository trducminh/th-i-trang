import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: {
    baseURL: "http://localhost:3100",
    channel: "chrome", // dùng Chrome đã cài trên máy, không cần tải trình duyệt riêng
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npx tsx tests/e2e/server.ts",
    url: "http://localhost:3100/api/health",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
