import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // SWC phát decorator metadata – Nest cần để tiêm phụ thuộc theo kiểu
  plugins: [swc.vite({ module: { type: "es6" } })],
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/dau_campus_test",
      JWT_SECRET: "test-secret",
      OUTBOX_POLL_MS: "0",
    },
  },
});
