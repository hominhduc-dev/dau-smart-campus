/** Áp dụng migration trong thư mục drizzle/ – dùng cho dev, CI và khi triển khai */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import path from "node:path";
import { createPool } from "./db.module.js";

export async function runMigrations(url?: string) {
  const pool = createPool(url);
  try {
    await migrate(drizzle(pool), { migrationsFolder: path.join(import.meta.dirname, "../../drizzle") });
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await runMigrations();
  console.log("Đã áp dụng migration");
}
