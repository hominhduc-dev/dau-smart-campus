/** Áp dụng migration trong thư mục drizzle/ – dùng cho dev, CI và khi triển khai */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createPool } from "./db.module.js";

export async function runMigrations(url?: string) {
  const pool = createPool(url);
  try {
    await migrate(drizzle(pool), { migrationsFolder: path.join(import.meta.dirname, "../../drizzle") });
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await runMigrations();
  console.log("Đã áp dụng migration");
}
