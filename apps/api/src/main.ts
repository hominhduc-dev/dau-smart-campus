import "reflect-metadata";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { StandardSchemaValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";

export async function createApp() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: process.env.VITEST ? ["error", "warn"] : undefined,
    cors: { origin: process.env.WEB_ORIGIN?.split(",") ?? true, exposedHeaders: ["Idempotency-Key"] },
  });
  app.useBodyParser("json", { limit: "10mb" });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  // Sau Nginx: lấy IP thật từ X-Forwarded-For để giới hạn đăng nhập theo IP (NFR-11). Ví dụ TRUST_PROXY=1
  if (process.env.TRUST_PROXY) app.set("trust proxy", /^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY);
  app.enableShutdownHooks();
  return app;
}

const entry = process.argv[1] ? resolve(process.argv[1]) : "";
const self = resolve(fileURLToPath(import.meta.url));
const isMain = Boolean(entry) && (process.platform === "win32" ? self.toLowerCase() === entry.toLowerCase() : self === entry);

if (isMain) {
  const app = await createApp();
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`DAU Smart Campus API: http://localhost:${port}`);
}
