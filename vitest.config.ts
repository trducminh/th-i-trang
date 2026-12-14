import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/global-setup.ts"],
    setupFiles: ["tests/setup-env.ts"],
    env: {
      DB_NAME: "web_thoi_trang_ai_test",
      JWT_SECRET: "test-secret",
      NODE_ENV: "test",
      STYLIST_RATE_LIMIT: "3",
      SMTP_HOST: "", // không gửi email thật khi chạy test
    },
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 120000,
  },
});
