import { query, getClient } from "./db";
import { getSqliteDb } from "./sqlite";
import { generateRegistrationId, isAdminEmail, normalizeEmail } from "./security";

const hasPg = () => Boolean(process.env.DATABASE_URL);

function normalizeSqliteService(row) {
  if (!row) return null;
  return { ...row, active: Boolean(row.active) };
}

function normalizeSqliteUser(row, includeHash = false) {
  if (!row) return null;
  const user = {
    ...row,
    email_verified: Boolean(row.email_verified),
    is_active: Boolean(row.is_active),
  };
  if (!includeHash) delete user.password_hash;
  return user;
}

// ---------------- SERVICES ----------------

export async function getServices({ includeInactive = false } = {}) {
  if (hasPg()) {
    const sql = includeInactive
      ? "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services ORDER BY id"
      : "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services WHERE active ORDER BY id";
    const { rows } = await query(sql);
    return rows;
  }
  const db = getSqliteDb();
  const sql = includeInactive
    ? "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services ORDER BY id"
    : "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services WHERE active = 1 ORDER BY id";
  return db.prepare(sql).all().map(normalizeSqliteService);
}

export async function getServiceById(serviceId) {
  const id = Number(serviceId);
  if (!id) return null;
  if (hasPg()) {
    const { rows } = await query(
      "SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services WHERE id=$1 AND active",
      [id]
    );
    return rows[0] || null;
  }
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT id,slug,name,description,duration,photo,preparation,fee_paise,active FROM services WHERE id=? AND active=1")
    .get(id);
  return normalizeSqliteService(row);
}

export async function updateServicePriceOrStatus(id, { fee_paise, active, description }) {
  const sid = Number(id);
  if (hasPg()) {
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
    return rows[0] || null;
  }
  const db = getSqliteDb();
  const existing = db.prepare("SELECT * FROM services WHERE id=?").get(sid);
  if (!existing) return null;
  const nextFee = typeof fee_paise === "number" && fee_paise >= 0 ? fee_paise : existing.fee_paise;
  const nextActive = typeof active === "boolean" ? (active ? 1 : 0) : existing.active;
  const nextDesc = typeof description === "string" && description.trim() ? description.trim() : existing.description;
  db.prepare(
    "UPDATE services SET fee_paise=?, active=?, description=?, updated_at=datetime('now') WHERE id=?"
  ).run(nextFee, nextActive, nextDesc, sid);
  return normalizeSqliteService(db.prepare("SELECT * FROM services WHERE id=?").get(sid));
}

// ---------------- USERS & OTP ----------------

export async function findUserByEmail(email) {
  const em = normalizeEmail(email);
  if (hasPg()) {
    const { rows } = await query(
      "SELECT id,email,name,phone,password_hash,role,email_verified,is_active,created_at FROM users WHERE email=$1",
      [em]
    );
    return rows[0] || null;
  }
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT id,email,name,phone,password_hash,role,email_verified,is_active,created_at FROM users WHERE email=?")
    .get(em);
  return normalizeSqliteUser(row, true);
}

export async function findUserById(id) {
  const uid = Number(id);
  if (hasPg()) {
    const { rows } = await query(
      "SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users WHERE id=$1",
      [uid]
    );
    return rows[0] || null;
  }
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users WHERE id=?")
    .get(uid);
  return normalizeSqliteUser(row, false);
}

export async function listUsers() {
  if (hasPg()) {
    const { rows } = await query(
      "SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users ORDER BY created_at DESC LIMIT 200"
    );
    return rows;
  }
  const db = getSqliteDb();
  return db
    .prepare("SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users ORDER BY id DESC LIMIT 200")
    .all()
    .map((u) => normalizeSqliteUser(u, false));
}

export async function updateUserAccess({ userId, isActive, role }) {
  const uid = Number(userId);
  const validRole = ["user", "staff", "admin"].includes(role) ? role : null;
  if (hasPg()) {
    const { rows } = await query(
      `UPDATE users
       SET is_active = COALESCE($2, is_active),
           role = COALESCE($3, role),
           updated_at = now()
       WHERE id=$1
       RETURNING id,email,name,phone,role,email_verified,is_active,created_at`,
      [uid, typeof isActive === "boolean" ? isActive : null, validRole]
    );
    return rows[0] || null;
  }
  const db = getSqliteDb();
  const existing = db.prepare("SELECT * FROM users WHERE id=?").get(uid);
  if (!existing) return null;
  const nextActive = typeof isActive === "boolean" ? (isActive ? 1 : 0) : existing.is_active;
  const nextRole = validRole || existing.role;
  db.prepare("UPDATE users SET is_active=?, role=?, updated_at=datetime('now') WHERE id=?").run(
    nextActive,
    nextRole,
    uid
  );
  return normalizeSqliteUser(
    db.prepare("SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users WHERE id=?").get(uid),
    false
  );
}

export async function upsertUserWithPassword({ email, name, phone = "", passwordHash }) {
  const em = normalizeEmail(email);
  const role = isAdminEmail(em) ? "admin" : "user";
  if (hasPg()) {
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
  }
  const db = getSqliteDb();
  const existing = db.prepare("SELECT * FROM users WHERE email=?").get(em);
  if (existing) {
    const nextName = name || existing.name || em.split("@")[0];
    const nextPhone = phone || existing.phone || "";
    const nextRole = isAdminEmail(em) ? "admin" : existing.role;
    db.prepare(
      "UPDATE users SET password_hash=?, name=?, phone=?, role=?, email_verified=1, updated_at=datetime('now') WHERE id=?"
    ).run(passwordHash, nextName, nextPhone, nextRole, existing.id);
    return normalizeSqliteUser(
      db.prepare("SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users WHERE id=?").get(existing.id),
      false
    );
  }
  const res = db
    .prepare(
      "INSERT INTO users (email, name, phone, password_hash, role, email_verified) VALUES (?, ?, ?, ?, ?, 1)"
    )
    .run(em, name || em.split("@")[0], phone, passwordHash, role);
  return normalizeSqliteUser(
    db
      .prepare("SELECT id,email,name,phone,role,email_verified,is_active,created_at FROM users WHERE id=?")
      .get(Number(res.lastInsertRowid)),
    false
  );
}

export async function saveOtpRecord({ email, purpose, otpHash, expiresAt }) {
  const em = normalizeEmail(email);
  const expIso = new Date(expiresAt).toISOString();
  if (hasPg()) {
    await query("DELETE FROM otp_codes WHERE email=$1 AND purpose=$2", [em, purpose]);
    await query("INSERT INTO otp_codes (email, purpose, otp_hash, expires_at) VALUES ($1, $2, $3, $4)", [
      em,
      purpose,
      otpHash,
      expIso,
    ]);
    return;
  }
  const db = getSqliteDb();
  db.prepare("DELETE FROM otp_codes WHERE email=? AND purpose=?").run(em, purpose);
  db.prepare("INSERT INTO otp_codes (email, purpose, otp_hash, expires_at) VALUES (?, ?, ?, ?)").run(
    em,
    purpose,
    otpHash,
    expIso
  );
}

export async function verifyOtpAttempt({ email, purpose, code, checkHash }) {
  const em = normalizeEmail(email);
  if (hasPg()) {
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
  }

  const db = getSqliteDb();
  const rec = db
    .prepare("SELECT id, otp_hash, attempts, expires_at FROM otp_codes WHERE email=? AND purpose=? ORDER BY id DESC LIMIT 1")
    .get(em, purpose);
  if (!rec) return { ok: false, error: "OTP not found. Please request a new code." };
  if (rec.attempts >= 5) return { ok: false, error: "Too many failed attempts. Please request a new OTP." };
  if (new Date(rec.expires_at).getTime() < Date.now()) return { ok: false, error: "OTP expired. Request a new code." };
  if (!checkHash(em, purpose, code, rec.otp_hash)) {
    db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id=?").run(rec.id);
    return { ok: false, error: "Incorrect OTP code." };
  }
  db.prepare("UPDATE otp_codes SET verified = 1 WHERE id=?").run(rec.id);
  return { ok: true };
}

export async function consumeVerifiedOtp({ email, purpose }) {
  const em = normalizeEmail(email);
  if (hasPg()) {
    const { rows } = await query(
      "SELECT id, expires_at, verified FROM otp_codes WHERE email=$1 AND purpose=$2 ORDER BY id DESC LIMIT 1",
      [em, purpose]
    );
    const rec = rows[0];
    if (!rec || !rec.verified || new Date(rec.expires_at).getTime() < Date.now()) return false;
    await query("DELETE FROM otp_codes WHERE id=$1", [rec.id]);
    return true;
  }

  const db = getSqliteDb();
  const rec = db
    .prepare("SELECT id, expires_at, verified FROM otp_codes WHERE email=? AND purpose=? ORDER BY id DESC LIMIT 1")
    .get(em, purpose);
  if (!rec || !rec.verified || new Date(rec.expires_at).getTime() < Date.now()) return false;
  db.prepare("DELETE FROM otp_codes WHERE id=?").run(rec.id);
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
    return {
      ...reg,
      payment_status: isFree ? "free" : "pending",
      payment_id: isFree ? "FREE_REGISTRATION" : "",
      order_id: "",
    };
  }

  const db = getSqliteDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    const ins = db
      .prepare(
        `INSERT INTO registrations
          (user_id, application_no, name, phone, email, address, service_id, service_name, amount_paise, status,
           preferred_slot_1, preferred_slot_2, appointment_status, terms_version, terms_accepted_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting_review', ?, ?, ?)`
      )
      .run(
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
        nowIso
      );
    const regId = Number(ins.lastInsertRowid);
    if (isFree) {
      db.prepare("INSERT OR IGNORE INTO documents (registration_id, application_no) VALUES (?, ?)").run(
        regId,
        applicationNo
      );
    }
    db.exec("COMMIT");
    const row = db.prepare("SELECT * FROM registrations WHERE id=?").get(regId);
    return {
      ...row,
      payment_status: isFree ? "free" : "pending",
      payment_id: isFree ? "FREE_REGISTRATION" : "",
      order_id: "",
    };
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

const SQLITE_REG_WITH_PAY = `
  SELECT r.*,
    COALESCE((SELECT p.razorpay_order_id FROM payments p WHERE p.registration_id = r.id ORDER BY p.id DESC LIMIT 1), '') AS order_id,
    COALESCE((SELECT p.razorpay_payment_id FROM payments p WHERE p.registration_id = r.id ORDER BY p.id DESC LIMIT 1), CASE WHEN r.amount_paise = 0 THEN 'FREE_REGISTRATION' ELSE '' END) AS payment_id,
    COALESCE((SELECT p.status FROM payments p WHERE p.registration_id = r.id ORDER BY p.id DESC LIMIT 1), CASE WHEN r.amount_paise = 0 THEN 'free' ELSE 'pending' END) AS payment_status,
    (SELECT p.paid_at FROM payments p WHERE p.registration_id = r.id ORDER BY p.id DESC LIMIT 1) AS paid_at
  FROM registrations r
`;

export async function getRegistrationById(id) {
  const rid = Number(id);
  if (!rid) return null;
  if (hasPg()) {
    const { rows } = await query(
      `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status, p.paid_at
       FROM registrations r
       LEFT JOIN LATERAL (
         SELECT razorpay_order_id, razorpay_payment_id, status, paid_at FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
       ) p ON true
       WHERE r.id=$1`,
      [rid]
    );
    return rows[0] || null;
  }
  const db = getSqliteDb();
  return db.prepare(`${SQLITE_REG_WITH_PAY} WHERE r.id=?`).get(rid) || null;
}

export async function getRegistrationByAppNo(appNo) {
  const code = String(appNo || "").trim().toUpperCase();
  if (!code) return null;
  if (hasPg()) {
    const { rows } = await query(
      `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status, p.paid_at
       FROM registrations r
       LEFT JOIN LATERAL (
         SELECT razorpay_order_id, razorpay_payment_id, status, paid_at FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
       ) p ON true
       WHERE r.application_no=$1`,
      [code]
    );
    return rows[0] || null;
  }
  const db = getSqliteDb();
  return db.prepare(`${SQLITE_REG_WITH_PAY} WHERE r.application_no=?`).get(code) || null;
}

export async function listRegistrationsForUser(userId) {
  const uid = Number(userId);
  if (hasPg()) {
    const { rows } = await query(
      `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status, p.paid_at
       FROM registrations r
       LEFT JOIN LATERAL (
         SELECT razorpay_order_id, razorpay_payment_id, status, paid_at FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
       ) p ON true
       WHERE r.user_id=$1
       ORDER BY r.created_at DESC`,
      [uid]
    );
    return rows;
  }
  const db = getSqliteDb();
  return db.prepare(`${SQLITE_REG_WITH_PAY} WHERE r.user_id=? ORDER BY r.id DESC`).all(uid);
}

export async function savePaymentOrder({ registrationId, orderId, amountPaise }) {
  if (hasPg()) {
    await query(
      "INSERT INTO payments (registration_id, razorpay_order_id, amount_paise, status) VALUES ($1,$2,$3,'created')",
      [registrationId, orderId, amountPaise]
    );
    return;
  }
  const db = getSqliteDb();
  db.prepare(
    "INSERT INTO payments (registration_id, razorpay_order_id, amount_paise, status) VALUES (?, ?, ?, 'created')"
  ).run(Number(registrationId), orderId, amountPaise);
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
            "SELECT r.application_no FROM payments p JOIN registrations r ON r.id=p.registration_id WHERE p.razorpay_order_id=$1",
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
        await c.query("UPDATE payments SET status='paid', razorpay_payment_id=$1, paid_at=now() WHERE id=$2", [
          paymentId,
          p.id,
        ]);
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

  const db = getSqliteDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    if (eventId) {
      const dup = db.prepare("SELECT id FROM payment_events WHERE event_id=?").get(eventId);
      if (dup) {
        const existing = db
          .prepare(
            "SELECT r.application_no FROM payments p JOIN registrations r ON r.id=p.registration_id WHERE p.razorpay_order_id=?"
          )
          .get(orderId);
        db.exec("COMMIT");
        return existing?.application_no;
      }
      db.prepare(
        "INSERT INTO payment_events (event_id, order_id, payment_id, event_type) VALUES (?, ?, ?, 'payment.captured')"
      ).run(eventId, orderId, paymentId);
    }

    const pay = db.prepare("SELECT id, registration_id, status FROM payments WHERE razorpay_order_id=?").get(orderId);
    if (!pay) throw new Error("Unknown order");
    if (pay.status !== "paid") {
      db.prepare("UPDATE payments SET status='paid', razorpay_payment_id=?, paid_at=datetime('now') WHERE id=?").run(
        paymentId,
        pay.id
      );
      db.prepare("UPDATE registrations SET status='confirmed' WHERE id=?").run(pay.registration_id);
    }
    const reg = db.prepare("SELECT application_no FROM registrations WHERE id=?").get(pay.registration_id);
    db.prepare("INSERT OR IGNORE INTO documents (registration_id, application_no) VALUES (?, ?)").run(
      pay.registration_id,
      reg.application_no
    );
    db.exec("COMMIT");
    return reg.application_no;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}

// ---------------- ADMIN & AUDIT ----------------

export async function listAllRegistrations() {
  if (hasPg()) {
    const { rows } = await query(
      `SELECT r.*, p.razorpay_order_id AS order_id, p.razorpay_payment_id AS payment_id, p.status AS payment_status, p.paid_at
       FROM registrations r
       LEFT JOIN LATERAL (
         SELECT razorpay_order_id, razorpay_payment_id, status, paid_at FROM payments WHERE registration_id=r.id ORDER BY id DESC LIMIT 1
       ) p ON true
       ORDER BY r.created_at DESC
       LIMIT 300`
    );
    return rows;
  }
  const db = getSqliteDb();
  return db.prepare(`${SQLITE_REG_WITH_PAY} ORDER BY r.id DESC LIMIT 300`).all();
}

export async function updateAppointmentDecision({ appNo, appointmentStatus, visitDate, adminNote, actorEmail }) {
  const code = String(appNo || "").trim().toUpperCase();
  const validStatuses = ["awaiting_review", "approved", "alternative_offered", "rejected", "checked_in", "completed"];
  const nextApptStatus = validStatuses.includes(appointmentStatus) ? appointmentStatus : "awaiting_review";
  const nowIso = new Date().toISOString();

  if (hasPg()) {
    const { rows } = await query(
      `UPDATE registrations
       SET appointment_status = $2,
           visit_date = $3,
           admin_note = $4,
           approved_by = $5,
           approved_at = $6,
           status = CASE WHEN $2 = 'completed' THEN 'completed' ELSE status END
       WHERE application_no = $1
       RETURNING *`,
      [code, nextApptStatus, visitDate || "", adminNote || "", actorEmail, nowIso]
    );
    if (rows.length) {
      await logAudit({
        actorEmail,
        action: "appointment_decision",
        target: code,
        details: `${nextApptStatus} | slot=${visitDate || "-"} | note=${adminNote || "-"}`,
      });
      return rows[0];
    }
    return null;
  }

  const db = getSqliteDb();
  const existing = db.prepare("SELECT * FROM registrations WHERE application_no=?").get(code);
  if (!existing) return null;
  const nextRegStatus = nextApptStatus === "completed" ? "completed" : existing.status;
  db.prepare(
    `UPDATE registrations
     SET appointment_status=?, visit_date=?, admin_note=?, approved_by=?, approved_at=?, status=?
     WHERE application_no=?`
  ).run(nextApptStatus, visitDate || "", adminNote || "", actorEmail, nowIso, nextRegStatus, code);

  await logAudit({
    actorEmail,
    action: "appointment_decision",
    target: code,
    details: `${nextApptStatus} | slot=${visitDate || "-"} | note=${adminNote || "-"}`,
  });

  return db.prepare(`${SQLITE_REG_WITH_PAY} WHERE r.application_no=?`).get(code);
}

export async function logAudit({ actorEmail = "system", action, target = "", details = "" }) {
  if (hasPg()) {
    await query("INSERT INTO audit_logs (actor_email, action, target, details) VALUES ($1,$2,$3,$4)", [
      actorEmail,
      action,
      target,
      details,
    ]);
    return;
  }
  const db = getSqliteDb();
  db.prepare("INSERT INTO audit_logs (actor_email, action, target, details) VALUES (?, ?, ?, ?)").run(
    actorEmail,
    action,
    target,
    details
  );
}

export async function listAuditLogs() {
  if (hasPg()) {
    const { rows } = await query(
      "SELECT id, actor_email, action, target, details, created_at FROM audit_logs ORDER BY id DESC LIMIT 150"
    );
    return rows;
  }
  const db = getSqliteDb();
  return db
    .prepare("SELECT id, actor_email, action, target, details, created_at FROM audit_logs ORDER BY id DESC LIMIT 150")
    .all();
}
