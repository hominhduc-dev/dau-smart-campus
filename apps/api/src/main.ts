import "reflect-metadata";
import { StandardSchemaValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";

export async function createApp() {
  const app = await NestFactory.create(AppModule, {
    logger: process.env.VITEST ? ["error", "warn"] : undefined,
    cors: { origin: process.env.WEB_ORIGIN?.split(",") ?? true, exposedHeaders: ["Idempotency-Key"] },
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableShutdownHooks();
  return app;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = await createApp();
  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`DAU Smart Campus API: http://localhost:${port}`);
}
