import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
const globalForDb = globalThis as unknown as { pool?: pg.Pool };
const pool = globalForDb.pool ?? new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10, idleTimeoutMillis: 30_000 });
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;
export const db = drizzle(pool);
