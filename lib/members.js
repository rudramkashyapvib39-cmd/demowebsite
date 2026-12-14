import { all, get, run, insert } from "./dbx";
import { generateOtpCode, hashOtp, verifyOtpHash, hashPassword, verifyPassword, normalizeEmail } from "./security";

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

// ---------- OTP (phone / email) ----------
export async function issueOtp({ channel, target, purpose }) {
  const code = generateOtpCode();
  await run("DELETE FROM auth_otps WHERE channel=? AND target=? AND purpose=?", [channel, target, purpose]);
  await run("INSERT INTO auth_otps (channel,target,purpose,otp_hash,expires_at) VALUES (?,?,?,?,?)", [
    channel, target, purpose, hashOtp(target, purpose, code), new Date(Date.now() + OTP_TTL_MS).toISOString(),
  ]);
  return code;
}

export async function consumeOtp({ channel, target, purpose, code }) {
  const row = await get("SELECT id,otp_hash,attempts,expires_at FROM auth_otps WHERE channel=? AND target=? AND purpose=? ORDER BY id DESC LIMIT 1", [channel, target, purpose]);
  if (!row) return { ok: false, error: "Please request a new code." };
  if (new Date(row.expires_at).getTime() < Date.now()) return { ok: false, error: "This code has expired. Request a new one." };
  if (Number(row.attempts) >= MAX_ATTEMPTS) return { ok: false, error: "Too many wrong attempts. Request a new code." };
  if (!verifyOtpHash(target, purpose, code, row.otp_hash)) {
    await run("UPDATE auth_otps SET attempts = attempts + 1 WHERE id=?", [row.id]);
    return { ok: false, error: "Incorrect code." };
  }
  await run("DELETE FROM auth_otps WHERE channel=? AND target=? AND purpose=?", [channel, target, purpose]);
  return { ok: true };
}

// ---------- Members (phone login) ----------
const USER_COLS = "id,email,name,phone,role,email_verified,is_active";
const clean = (u) => u && { ...u, email_verified: Boolean(Number(u.email_verified) || u.email_verified === true), is_active: Boolean(Number(u.is_active) || u.is_active === true) };

export async function findOrCreateMember(phone) {
  let u = await get(`SELECT ${USER_COLS} FROM users WHERE phone=? AND role='user' ORDER BY id LIMIT 1`, [phone]);
  if (!u) {
    const id = await insert("INSERT INTO users (email,name,phone,password_hash,role,email_verified) VALUES (?,?,?,?,?,?)", [`${phone}@phone.motionx`, "", phone, "!", "user", false]);
    u = await get(`SELECT ${USER_COLS} FROM users WHERE id=?`, [id]);
  }
  return clean(u);
}

export async function getMember(id) { return clean(await get(`SELECT ${USER_COLS} FROM users WHERE id=?`, [id])); }

export async function setVerifiedEmail(userId, email) {
  const em = normalizeEmail(email);
  const clash = await get("SELECT id FROM users WHERE email=? AND id<>?", [em, userId]);
  if (clash) return { ok: false, error: "This email is already linked to another phone number." };
  await run("UPDATE users SET email=?, email_verified=? WHERE id=?", [em, true, userId]);
  return { ok: true };
}

// ---------- Admin login (ID + password; seeded from .env.local) ----------
export async function ensureAdminFromEnv() {
  const id = normalizeEmail(process.env.ADMIN_ID);
  const pw = String(process.env.ADMIN_PASSWORD || "");
  if (!id || pw.length < 8) return false;
  const u = await get("SELECT id,password_hash,role FROM users WHERE email=?", [id]);
  if (!u) {
    await insert("INSERT INTO users (email,name,phone,password_hash,role,email_verified) VALUES (?,?,?,?,?,?)", [id, "Administrator", "", hashPassword(pw), "admin", true]);
  } else if (u.role !== "admin" || !verifyPassword(pw, u.password_hash)) {
    await run("UPDATE users SET password_hash=?, role='admin' WHERE id=?", [hashPassword(pw), u.id]);
  }
  return true;
}

export async function findAdmin(id) {
  const u = await get("SELECT id,email,name,role,is_active,password_hash FROM users WHERE email=? AND role='admin'", [normalizeEmail(id)]);
  return u && { ...u, is_active: Boolean(Number(u.is_active) || u.is_active === true) };
}

// ---------- Slots ----------
const istToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export function slotLabel(s) {
  const [y, m, d] = String(s.slot_date).split("-");
  return `${d} ${MON[Number(m) - 1]} ${y}, ${s.start_time}–${s.end_time}`;
}

// Slots belong to one service. Older slots without a service (service_id NULL) stay usable for every service.
let slotColumnReady = false;
async function ensureSlotServiceColumn() {
  if (slotColumnReady) return;
  try { await get("SELECT service_id FROM slots LIMIT 1"); }
  catch {
    try { await run("ALTER TABLE slots ADD COLUMN service_id INTEGER"); } catch { /* already added by a parallel request */ }
  }
  slotColumnReady = true;
}

export async function listSlots({ admin = false, serviceId } = {}) {
  await ensureSlotServiceColumn();
  const conds = [], params = [];
  if (!admin) { conds.push("s.active=1", "s.slot_date >= ?"); params.push(istToday()); }
  if (serviceId) { conds.push("(s.service_id = ? OR s.service_id IS NULL)"); params.push(Number(serviceId)); }
  const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
  const rows = await all(
    `SELECT s.id,s.service_id,s.slot_date,s.start_time,s.end_time,s.capacity,s.active,
       (SELECT COUNT(*) FROM registrations r WHERE r.preferred_slot_1 = CAST(s.id AS TEXT) AND r.appointment_status <> 'rejected') AS booked
     FROM slots s ${where} ORDER BY s.slot_date, s.start_time`, params);
  const out = rows.map((s) => ({ ...s, service_id: s.service_id == null ? null : Number(s.service_id), active: Boolean(Number(s.active)), capacity: Number(s.capacity), booked: Number(s.booked), remaining: Math.max(0, Number(s.capacity) - Number(s.booked)), label: slotLabel(s) }));
  if (!admin) return out;
  // Admin also sees every booking made against each slot.
  const regs = await all("SELECT id,application_no,name,phone,appointment_status,preferred_slot_1 FROM registrations WHERE appointment_status <> 'rejected' ORDER BY id");
  const by = new Map();
  for (const r of regs) { const k = String(r.preferred_slot_1); if (!by.has(k)) by.set(k, []); by.get(k).push({ id: r.id, application_no: r.application_no, name: r.name, phone: r.phone, status: r.appointment_status }); }
  return out.map((s) => ({ ...s, bookings: by.get(String(s.id)) || [] }));
}

export async function getSlot(id) { return (await listSlots({ admin: true })).find((s) => s.id === Number(id)) || null; }

export async function saveSlot({ id, service_id, slot_date, start_time, end_time, capacity, active }) {
  await ensureSlotServiceColumn();
  const okDate = /^\d{4}-\d{2}-\d{2}$/.test(slot_date), okT = (t) => /^\d{2}:\d{2}$/.test(t);
  if (!okDate || !okT(start_time) || !okT(end_time) || start_time >= end_time) throw new Error("Enter a valid date and a start time earlier than the end time.");
  const sid = service_id ? Number(service_id) : null;
  if (!sid) throw new Error("Choose the service this slot is for.");
  const cap = Math.max(0, Math.min(500, Number(capacity) || 0));
  if (id) {
    const cur = await getSlot(id);
    if (cur && cap < cur.booked) throw new Error(`${cur.booked} already booked; number of slots cannot be lower than that.`);
    await run("UPDATE slots SET service_id=?,slot_date=?,start_time=?,end_time=?,capacity=?,active=? WHERE id=?", [sid, slot_date, start_time, end_time, cap, active ? 1 : 0, Number(id)]);
    return Number(id);
  }
  return insert("INSERT INTO slots (service_id,slot_date,start_time,end_time,capacity,active) VALUES (?,?,?,?,?,?)", [sid, slot_date, start_time, end_time, cap, active === false ? 0 : 1]);
}

export async function deleteSlot(id) {
  const s = await getSlot(id);
  if (!s) return;
  if (s.booked > 0) await run("UPDATE slots SET active=0 WHERE id=?", [s.id]); // keep history
  else await run("DELETE FROM slots WHERE id=?", [s.id]);
}

// ---------- Services (admin) ----------
export async function saveService({ id, name, description, duration, preparation, fee, active }) {
  const nm = String(name || "").trim();
  if (!nm) throw new Error("Service name is required.");
  const fee_paise = Math.max(0, Math.round(Number(fee) * 100) || 0);
  if (id) {
    await run("UPDATE services SET name=?,description=?,duration=?,preparation=?,fee_paise=?,active=? WHERE id=?",
      [nm, description || "", duration || "45 mins", preparation || "", fee_paise, active !== false, Number(id)]);
    return Number(id);
  }
  const slug = `${nm.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Math.random().toString(36).slice(2, 6)}`;
  return insert("INSERT INTO services (slug,name,description,duration,photo,preparation,fee_paise,active) VALUES (?,?,?,?,?,?,?,?)",
    [slug, nm, description || "", duration || "45 mins", "/images/services/gait-analysis.jpg", preparation || "", fee_paise, active !== false]);
}

// ---------- Read-only database viewer ----------
export const VIEW_TABLES = ["registrations", "payments", "payment_events", "users", "services", "slots", "documents", "audit_logs"];

export async function tableOverview() {
  const out = [];
  for (const t of VIEW_TABLES) out.push({ name: t, count: Number((await get(`SELECT COUNT(*) AS c FROM ${t}`)).c) });
  return out;
}

export async function tableRows(name) {
  if (!VIEW_TABLES.includes(name)) throw new Error("Unknown table.");
  const rows = await all(`SELECT * FROM ${name} ORDER BY id DESC LIMIT 200`);
  return rows.map((r) => { const o = { ...r }; delete o.password_hash; return o; });
}
