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
      // SLA: tắt vòng quét tự động (test gọi trực tiếp); BullMQ dùng Redis DB 1 + tiền tố riêng để không đụng dữ liệu dev
      SLA_SWEEP_MS: "0",
      REDIS_URL: process.env.TEST_REDIS_URL ?? "redis://localhost:6379/1",
      SLA_QUEUE_PREFIX: "dau-test",
      // AI: không gọi LLM thật trong test – test gắn client giả qua AiClassifier.useClient
      AI_PROVIDER: "",
      AI_API_KEY: "",
      // Storage: luôn dùng ổ đĩa cục bộ trong test E2E dù shell có đặt biến Supabase
      SUPABASE_URL: "",
      SUPABASE_SECRET_KEY: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
      SUPABASE_STORAGE_BUCKET: "",
    },
  },
});
