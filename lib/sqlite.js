import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);

function getDbPath() {
  return process.env.SQLITE_DB_PATH || path.join(process.cwd(), "data", "motionx.db");
}

export function getSqliteDb() {
  const dbPath = getDbPath();
  if (globalThis.__motionxSqlite && globalThis.__motionxSqlitePath === dbPath) {
    return globalThis.__motionxSqlite;
  }

  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(dbPath);

  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA foreign_keys = ON;");

  const schemaPath = path.join(process.cwd(), "db", "sqlite-schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf8");
  db.exec(schemaSql);

  globalThis.__motionxSqlite = db;
  globalThis.__motionxSqlitePath = dbPath;
  return db;
}
