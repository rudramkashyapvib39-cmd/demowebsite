import fs from "fs";
import os from "os";
import path from "path";
import { query, getClient } from "./db";
import { defaultServices } from "./servicesData";
import { generateRegistrationId, isAdminEmail, normalizeEmail } from "./security";

const STORE_FILE = path.join(os.tmpdir(), "motionx-lab-local-store.json");
const hasPg = () => Boolean(process.env.DATABASE_URL);

function loadLocalStore() {
  if (!globalThis.__motionxLocalStore) {
    let initial = null;
    try {
      if (fs.existsSync(STORE_FILE)) {
        initial = JSON.parse(fs.readFileSync(STORE_FILE, "utf8"));
      }
    } catch {}
    globalThis.__motionxLocalStore = initial || {
      nextUserId: 1,
      nextRegId: 1,
      nextPayId: 1,
      users: [],
      otps: [],
      services: defaultServices.map((s) => ({ ...s, active: true })),
      registrations: [],
      payments: [],
      paymentEvents: [],
      documents: [],
      auditLogs: [],
    };
  }
  return globalThis.__motionxLocalStore;
}

function saveLocalStore(store) {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch {}
}

// ---------------- SERVICES ----------------

export async function getServices({ includeInactive = false } = {}) {
  if (hasPg()) {
    try {
      const sql = includeInactive
        ? "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services ORDER BY id"
        : "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services WHERE active ORDER BY id";
      const { rows } = await query(sql);
      if (rows.length) return rows;
    } catch {}
  }
  const s = loadLocalStore();
  return includeInactive ? s.services : s.services.filter((x) => x.active);
}

export async function getServiceById(serviceId) {
  const id = Number(serviceId);
  if (!id) return null;
  if (hasPg()) {
    try {
      const { rows } = await query(
        "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services WHERE id=$1 AND active",
        [id]
      );
      if (rows.length) return rows[0];
    } catch {}
  }
  const s = loadLocalStore();
  return s.services.find((x) => x.id === id && x.active) || null;
}

export async function updateServicePriceOrStatus(id, { fee_paise, active, description }) {
  const sid = Number(id);
  if (hasPg()) {
    try {
      const { rows } = await query(
        `UPDATE services
         SET fee_paise = COALESCE($2, fee_paise),
             active = COALESCE($3, active),
             description = COALESCE($4, description),
             updated_at = now()
         WHERE id=$1
         RETURNING id,slug,name,description,duration,photo,preparation,fee_paise,active`,
        [sid, fee_paise ?? null, active ?? null, description ?? null]
      );
      if (rows.length) return rows[0];
    } catch {}
  }
  const s = loadLocalStore();
  const svc = s.services.find((x) => x.id === sid);
  if (!svc) return null;
  if (typeof fee_paise === "number" && fee_paise >= 0) svc.fee_paise = fee_paise;
  if (typeof active === "boolean") svc.active = active;
  if (typeof description === "string" && description.trim()) svc.description = description.trim();
  saveLocalStore(s);
  return svc;
}

// ---------------- USERS & OTP ----------------

export async function findUserByEmail(email) {
  const em = normalizeEmail(email);
  if (hasPg()) {
    try {
      const { rows } = await query(
        "SELECT id,email,name,phone,password_hash,role,email_verified,is_active,created_at FROM users WHERE email=$1",
        [em]
      );
      return rows[0] || null;
    } catch {}
  }
  const s = loadLocalStore();
  return s.users.find((u) => u.email === em) || null;
}

export async function findUserById(id) {
  const uid = Number(id);
  if (hasPg()) {
    try {
      const { rows } = await query(
        "SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users WHERE id=$1",
        [uid]
      );
      return rows[0] || null;
    } catch {}
  }
  const s = loadLocalStore();
  const u = s.users.find((x) => x.id === uid);
  if (!u) return null;
  const { password_hash, ...safe } = u;
  return safe;
}

export async function upsertUserWithPassword({ email, name, phone = "", passwordHash }) {
  const em = normalizeEmail(email);
  const role = isAdminEmail(em) ? "admin" : "user";
  if (hasPg()) {
    try {
      const { rows } = await query(
        `INSERT INTO users (email, name, phone, password_hash, role, email_verified)
         VALUES ($1, $2, $3, $4, $5, true)
         ON CONFLICT (email) DO UPDATE
         SET password_hash = EXCLUDED.password_hash,
             name = COALESCE(NULLIF(EXCLUDED.name, ''), users.name),
             phone = COALESCE(NULLIF(EXCLUDED.phone, ''), users.phone),
             email_verified = true,
             updated_at = now()
         RETURNING id, email, name, phone, role, email_verified`,
        [em, name || em.split("@")[0], phone, passwordHash, role]
      );
      return rows[0];
    } catch {}
  }
  const s = loadLocalStore();
  let u = s.users.find((x) => x.email === em);
  if (u) {
    u.password_hash = passwordHash;
    if (name) u.name = name;
    if (phone) u.phone = phone;
    u.email_verified = true;
    u.role = isAdminEmail(em) ? "admin" : u.role;
  } else {
    u = {
      id: s.nextUserId++,
      email: em,
      name: name || em.split("@")[0],
      phone,
      password_hash: passwordHash,
      role,
      email_verified: true,
      is_active: true,
      created_at: new Date().toISOString(),
    };
    s.users.push(u);
  }
  saveLocalStore(s);
  const { password_hash, ...safe } = u;
  return safe;
}

export async function saveOtpRecord({ email, purpose, otpHash, expiresAt }) {
  const em = normalizeEmail(email);
  if (hasPg()) {
    try {
      await query("DELETE FROM otp_codes WHERE email=$1 AND purpose=$2", [em, purpose]);
      await query(
        "INSERT INTO otp_codes (email, purpose, otp_hash, expires_at) VALUES ($1, $2, $3, $4)",
        [em, purpose, otpHash, expiresAt]
      );
      return;
    } catch {}
  }
  const s = loadLocalStore();
  s.otps = s.otps.filter((o) => !(o.email === em && o.purpose === purpose));
  s.otps.push({
    email: em,
    purpose,
    otp_hash: otpHash,
    attempts: 0,
    verified: false,
    expires_at: new Date(expiresAt).toISOString(),
  });
  saveLocalStore(s);
}

export async function verifyOtpAttempt({ email, purpose, code, checkHash }) {
  const em = normalizeEmail(email);
  if (hasPg()) {
    try {
      const { rows } = await query(
        "SELECT id, otp_hash, attempts, expires_at FROM otp_codes WHERE email=$1 AND purpose=$2 ORDER BY id DESC LIMIT 1",
        [em, purpose]
      );
      const rec = rows[0];
      if (!rec) return { ok: false, error: "OTP not found. Please request a new code." };
      if (rec.attempts >= 5) return { ok: false, error: "Too many failed attempts. Please request a new OTP." };
      if (new Date(rec.expires_at).getTime() < Date.now()) return { ok: false, error: "OTP expired. Request a new code." };
      if (!checkHash(em, purpose, code, rec.otp_hash)) {
        await query("UPDATE otp_codes SET attempts = attempts + 1 WHERE id=$1", [rec.id]);
        return { ok: false, error: "Incorrect OTP code." };
      }
      await query("UPDATE otp_codes SET verified = true WHERE id=$1", [rec.id]);
      return { ok: true };
    } catch {}
  }
  const s = loadLocalStore();
  const rec = s.otps.find((o) => o.email === em && o.purpose === purpose);
  if (!rec) return { ok: false, error: "OTP not found. Please request a new code." };
  if (rec.attempts >= 5) return { ok: false, error: "Too many failed attempts. Please request a new OTP." };
  if (new Date(rec.expires_at).getTime() < Date.now()) return { ok: false, error: "OTP expired. Request a new code." };
  if (!checkHash(em, purpose, code, rec.otp_hash)) {
    rec.attempts += 1;
    saveLocalStore(s);
    return { ok: false, error: "Incorrect OTP code." };
  }
  rec.verified = true;
  saveLocalStore(s);
  return { ok: true };
}

export async function consumeVerifiedOtp({ email, purpose }) {
  const em = normalizeEmail(email);
  if (hasPg()) {
    try {
      const { rows } = await query(
        "SELECT id, expires_at, verified FROM otp_codes WHERE email=$1 AND purpose=$2 ORDER BY id DESC LIMIT 1",
        [em, purpose]
      );
      const rec = rows[0];
      if (!rec || !rec.verified || new Date(rec.expires_at).getTime() < Date.now()) return false;
      await query("DELETE FROM otp_codes WHERE id=$1", [rec.id]);
      return true;
    } catch {}
  }
  const s = loadLocalStore();
  const idx = s.otps.findIndex(
    (o) => o.email === em && o.purpose === purpose && o.verified && new Date(o.expires_at).getTime() >= Date.now()
  );
  if (idx === -1) return false;
  s.otps.splice(idx, 1);
  saveLocalStore(s);
  return true;
}

// ---------------- REGISTRATIONS & PAYMENTS ----------------

export async function createRegistrationRecord({
  userId,
  name,
  phone,
  email,
  address,
  service,
  preferredSlot1,
  preferredSlot2 = "",
  termsVersion = "v1.0",
}) {
  const applicationNo = generateRegistrationId();
  const isFree = service.fee_paise === 0;
  const status = isFree ? "confirmed" : "awaiting_payment";
  const nowIso = new Date().toISOString();

  if (hasPg()) {
    try {
      const { rows } = await query(
        `INSERT INTO registrations
          (user_id, application_no, name, phone, email, address, service_id, service_name, amount_paise, status,
           preferred_slot_1, preferred_slot_2, appointment_status, terms_version, terms_accepted_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'awaiting_review',$13,$14)
         RETURNING *`,
        [
          userId,
          applicationNo,
          name,
          phone,
          normalizeEmail(email),
          address,
          service.id,
          service.name,
          service.fee_paise,
          status,
          preferredSlot1,
          preferredSlot2,
          termsVersion,
          nowIso,
        ]
      );
      const reg = rows[0];
      if (isFree) {
        await query(
          "INSERT INTO documents (registration_id, application_no) VALUES ($1, $2) ON CONFLICT (application_no) DO NOTHING",
          [reg.id, reg.application_no]
        );
      }
      return reg;
    } catch {}
  }

  const s = loadLocalStore();
  const reg = {
    id: s.nextRegId++,
    user_id: userId,
    application_no: applicationNo,
    name,
    phone,
    email: normalizeEmail(email),
    address,
    service_id: service.id,
    service_name: service.name,
    amount_paise: service.fee_paise,
    status,
    payment_status: isFree ? "free" : "pending",
    payment_id: isFree ? "FREE_REGISTRATION" : "",
    order_id: "",
    preferred_slot_1: preferredSlot1,
    preferred_slot_2: preferredSlot2,
    appointment_status: "awaiting_review",
    visit_date: "",
    admin_note: "",
    terms_version: termsVersion,
    terms_accepted_at: nowIso,
    created_at: nowIso,
  };
  s.registrations.push(reg);
  if (isFree) {
    s.documents.push({ registration_id: reg.id, application_no: reg.application_no, generated_at: nowIso });
  }
  saveLocalStore(s);
  return reg;
}

export async function getRegistrationById(id) {
  const rid = Number(id);
  if (!rid) return null;
  if (hasPg()) {
    try {
      const { rows } = await query(
        `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status
         FROM registrations r
         LEFT JOIN LATERAL (
           SELECT razorpay_order_id, razorpay_payment_id, status FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
         ) p ON true
         WHERE r.id=$1`,
        [rid]
      );
      return rows[0] || null;
    } catch {}
  }
  const s = loadLocalStore();
  return s.registrations.find((r) => r.id === rid) || null;
}

export async function getRegistrationByAppNo(appNo) {
  const code = String(appNo || "").trim().toUpperCase();
  if (!code) return null;
  if (hasPg()) {
    try {
      const { rows } = await query(
        `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status
         FROM registrations r
         LEFT JOIN LATERAL (
           SELECT razorpay_order_id, razorpay_payment_id, status FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
         ) p ON true
         WHERE r.application_no=$1`,
        [code]
      );
      return rows[0] || null;
    } catch {}
  }
  const s = loadLocalStore();
  return s.registrations.find((r) => r.application_no === code) || null;
}

export async function listRegistrationsForUser(userId) {
  const uid = Number(userId);
  if (hasPg()) {
    try {
      const { rows } = await query(
        `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status
         FROM registrations r
         LEFT JOIN LATERAL (
           SELECT razorpay_order_id, razorpay_payment_id, status FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
         ) p ON true
         WHERE r.user_id=$1
         ORDER BY r.created_at DESC`,
        [uid]
      );
      return rows;
    } catch {}
  }
  const s = loadLocalStore();
  return s.registrations.filter((r) => r.user_id === uid).slice().reverse();
}

export async function savePaymentOrder({ registrationId, orderId, amountPaise }) {
  if (hasPg()) {
    try {
      await query(
        "INSERT INTO payments (registration_id, razorpay_order_id, amount_paise, status) VALUES ($1,$2,$3,'created')",
        [registrationId, orderId, amountPaise]
      );
      return;
    } catch {}
  }
  const s = loadLocalStore();
  s.payments.push({
    id: s.nextPayId++,
    registration_id: Number(registrationId),
    razorpay_order_id: orderId,
    razorpay_payment_id: "",
    amount_paise: amountPaise,
    status: "created",
    paid_at: null,
  });
  const reg = s.registrations.find((r) => r.id === Number(registrationId));
  if (reg) {
    reg.order_id = orderId;
    reg.payment_status = "created";
  }
  saveLocalStore(s);
}

export async function markPaymentPaid({ orderId, paymentId, eventId = null }) {
  if (hasPg()) {
    const c = await getClient();
    try {
      await c.query("BEGIN");
      if (eventId) {
        const dup = await c.query("SELECT id FROM payment_events WHERE event_id=$1", [eventId]);
        if (dup.rows.length) {
          const existing = await c.query(
            `SELECT r.application_no FROM payments p JOIN registrations r ON r.id=p.registration_id WHERE p.razorpay_order_id=$1`,
            [orderId]
          );
          await c.query("COMMIT");
          return existing.rows[0]?.application_no;
        }
        await c.query(
          "INSERT INTO payment_events (event_id, order_id, payment_id, event_type) VALUES ($1,$2,$3,'payment.captured')",
          [eventId, orderId, paymentId]
        );
      }

      const { rows } = await c.query(
        "SELECT id, registration_id, status FROM payments WHERE razorpay_order_id=$1 FOR UPDATE",
        [orderId]
      );
      if (!rows.length) throw new Error("Unknown order");
      const p = rows[0];
      if (p.status !== "paid") {
        await c.query(
          "UPDATE payments SET status='paid', razorpay_payment_id=$1, paid_at=now() WHERE id=$2",
          [paymentId, p.id]
        );
        await c.query("UPDATE registrations SET status='confirmed' WHERE id=$1", [p.registration_id]);
      }
      const r = await c.query("SELECT application_no FROM registrations WHERE id=$1", [p.registration_id]);
      const appNo = r.rows[0].application_no;
      await c.query(
        "INSERT INTO documents (registration_id, application_no) VALUES ($1,$2) ON CONFLICT (application_no) DO NOTHING",
        [p.registration_id, appNo]
      );
      await c.query("COMMIT");
      return appNo;
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }
  }

  const s = loadLocalStore();
  if (eventId && s.paymentEvents.includes(eventId)) {
    const pay = s.payments.find((x) => x.razorpay_order_id === orderId);
    const reg = pay ? s.registrations.find((r) => r.id === pay.registration_id) : null;
    return reg?.application_no;
  }
  if (eventId) s.paymentEvents.push(eventId);

  const pay = s.payments.find((x) => x.razorpay_order_id === orderId);
  if (!pay) throw new Error("Unknown order");
  if (pay.status !== "paid") {
    pay.status = "paid";
    pay.razorpay_payment_id = paymentId;
    pay.paid_at = new Date().toISOString();
  }
  const reg = s.registrations.find((r) => r.id === pay.registration_id);
  if (!reg) throw new Error("Registration missing");
  reg.status = "confirmed";
  reg.payment_status = "paid";
  reg.payment_id = paymentId;
  reg.order_id = orderId;
  if (!s.documents.some((d) => d.application_no === reg.application_no)) {
    s.documents.push({
      registration_id: reg.id,
      application_no: reg.application_no,
      generated_at: new Date().toISOString(),
    });
  }
  saveLocalStore(s);
  return reg.application_no;
}

// ---------------- ADMIN & AUDIT ----------------

export async function listAllRegistrations() {
  if (hasPg()) {
    try {
      const { rows } = await query(
        `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status
         FROM registrations r
         LEFT JOIN LATERAL (
           SELECT razorpay_order_id, razorpay_payment_id, status FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
         ) p ON true
         ORDER BY r.created_at DESC
         LIMIT 200`
      );
      return rows;
    } catch {}
  }
  const s = loadLocalStore();
  return s.registrations.slice().reverse();
}

export async function updateAppointmentDecision({ appNo, appointmentStatus, visitDate, adminNote, actorEmail }) {
  const code = String(appNo || "").trim().toUpperCase();
  if (hasPg()) {
    try {
      const { rows } = await query(
        `UPDATE registrations
         SET appointment_status = $2,
             visit_date = $3,
             admin_note = $4
         WHERE application_no = $1
         RETURNING *`,
        [code, appointmentStatus, visitDate || "", adminNote || ""]
      );
      if (rows.length) {
        await logAudit({
          actorEmail,
          action: "appointment_decision",
          target: code,
          details: `${appointmentStatus} (${visitDate || "no date"})`,
        });
        return rows[0];
      }
    } catch {}
  }
  const s = loadLocalStore();
  const reg = s.registrations.find((r) => r.application_no === code);
  if (!reg) return null;
  reg.appointment_status = appointmentStatus;
  reg.visit_date = visitDate || "";
  reg.admin_note = adminNote || "";
  s.auditLogs.unshift({
    id: s.auditLogs.length + 1,
    actor_email: actorEmail,
    action: "appointment_decision",
    target: code,
    details: `${appointmentStatus} (${visitDate || "no date"})`,
    created_at: new Date().toISOString(),
  });
  saveLocalStore(s);
  return reg;
}

export async function logAudit({ actorEmail = "system", action, target = "", details = "" }) {
  if (hasPg()) {
    try {
      await query(
        "INSERT INTO audit_logs (actor_email, action, target, details) VALUES ($1,$2,$3,$4)",
        [actorEmail, action, target, details]
      );
      return;
    } catch {}
  }
  const s = loadLocalStore();
  s.auditLogs.unshift({
    id: s.auditLogs.length + 1,
    actor_email: actorEmail,
    action,
    target,
    details,
    created_at: new Date().toISOString(),
  });
  if (s.auditLogs.length > 250) s.auditLogs.length = 250;
  saveLocalStore(s);
}

export async function listAuditLogs() {
  if (hasPg()) {
    try {
      const { rows } = await query(
        "SELECT id, actor_email, action, target, details, created_at FROM audit_logs ORDER BY id DESC LIMIT 100"
      );
      return rows;
    } catch {}
  }
  return loadLocalStore().auditLogs;
}
