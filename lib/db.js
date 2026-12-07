import { Pool } from "pg";

// One pool reused across hot reloads / serverless invocations.
const pool = globalThis._pgPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost") ? false : { rejectUnauthorized: false },
  max: 5,
});
globalThis._pgPool = pool;

export const query = (text, params) => pool.query(text, params);
export const getClient = () => pool.connect();
