import pg from "pg";
import fs from "node:fs/promises";
import path from "node:path";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const sql = await fs.readFile(path.resolve(process.cwd(), "../../database/migrations/0001_initial.sql"), "utf8");
  await pool.query(sql);
  console.log("PETRUS database schema applied.");
} finally { await pool.end(); }
