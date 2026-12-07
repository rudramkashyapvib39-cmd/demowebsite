import { query } from "../../../lib/db";
export async function markFree(id) {
  const r = await query(`UPDATE registrations SET status='registered', application_no='MX-'||to_char(now(),'YYYY')||'-'||lpad(nextval('application_seq')::text,5,'0') WHERE id=$1 RETURNING application_no`, [id]);
  return r.rows[0].application_no;
}
