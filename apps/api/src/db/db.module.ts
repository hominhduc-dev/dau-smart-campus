import { Global, Inject, Module, type OnApplicationShutdown } from "@nestjs/common";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

export type Db = NodePgDatabase<typeof schema>;
/** Kiểu transaction của Drizzle – dùng cho hàm nhận cả db lẫn tx */
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export const DB = Symbol("DB");
export const PG_POOL = Symbol("PG_POOL");
export const InjectDb = () => Inject(DB);

export function createPool(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("Thiếu biến môi trường DATABASE_URL");
  return new pg.Pool({ connectionString: url, max: Number(process.env.DB_POOL_MAX ?? 10) });
}

@Global()
@Module({
  providers: [
    { provide: PG_POOL, useFactory: () => createPool() },
    { provide: DB, inject: [PG_POOL], useFactory: (pool: pg.Pool) => drizzle(pool, { schema }) },
  ],
  exports: [DB, PG_POOL],
})
export class DbModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
