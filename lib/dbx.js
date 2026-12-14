// Tiny portable SQL helper: write SQL with "?" placeholders; works on PostgreSQL and SQLite.
import { query } from "./db";
import { getSqliteDb } from "./sqlite";

const hasPg = () => Boolean(process.env.DATABASE_URL);
const toPg = (sql) => { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); };
const lite = (params) => params.map((p) => (typeof p === "boolean" ? (p ? 1 : 0) : p === undefined ? null : p));

export async function all(sql, params = []) {
  if (hasPg()) return (await query(toPg(sql), params)).rows;
  return getSqliteDb().prepare(sql).all(...lite(params));
}
export async function get(sql, params = []) { return (await all(sql, params))[0] || null; }
export async function run(sql, params = []) {
  if (hasPg()) { const r = await query(toPg(sql), params); return { changes: r.rowCount }; }
  const r = getSqliteDb().prepare(sql).run(...lite(params));
  return { changes: Number(r.changes) };
}
export async function insert(sql, params = []) {
  if (hasPg()) { const r = await query(`${toPg(sql)} RETURNING id`, params); return r.rows[0].id; }
  const r = getSqliteDb().prepare(sql).run(...lite(params));
  return Number(r.lastInsertRowid);
}
