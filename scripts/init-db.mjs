import { readFileSync } from "fs";
import path from "path";

if (process.env.DATABASE_URL) {
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query(readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8"));
  await client.end();
  console.log("PostgreSQL database initialized.");
} else {
  const { getSqliteDb } = await import("../lib/sqlite.js");
  const db = getSqliteDb();
  const count = db.prepare("SELECT COUNT(*) AS c FROM services").get();
  console.log(`SQLite database ready at data/motionx.db (${count.c} services seeded).`);
}
