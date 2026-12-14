"use client";
import { useCallback, useEffect, useState } from "react";
import { LogOut, Lock } from "lucide-react";
import styles from "./admin.module.css";

const TABS = ["Registrations", "Services", "Slots", "Database", "Users", "Audit"];
const APPT = [["awaiting_review", "Awaiting review"], ["approved", "Approved"], ["alternative_offered", "Offer new slot"], ["rejected", "Rejected"], ["checked_in", "Checked in"], ["completed", "Completed"]];
const inr = (p) => (p ? `₹${(p / 100).toLocaleString("en-IN")}` : "Free");

async function post(url, body) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Request failed.");
  return d;
}

function Login({ onDone }) {
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await post("/api/admin/login", { id, password: pw }); onDone(); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <form className={`${styles.card} ${styles.login}`} onSubmit={submit}>
      <h2><Lock size={20} /> Admin login</h2>
      <label htmlFor="aid">Admin ID</label>
      <input id="aid" value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" required />
      <label htmlFor="apw">Password</label>
      <input id="apw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
      {err && <p className={styles.err} role="alert">{err}</p>}
      <button className={styles.btn} disabled={busy}>{busy ? "Checking…" : "Log in"}</button>
    </form>
  );
}

function RegRow({ r, slots, act }) {
  const [st, setSt] = useState(r.appointment_status);
  const [visit, setVisit] = useState(r.visit_date || r.slot_label || "");
  const [note, setNote] = useState(r.admin_note || "");
  const labels = [...new Set([r.slot_label, r.visit_date, ...slots.filter((s) => s.active).map((s) => s.label)].filter(Boolean))];
  return (
    <li className={styles.item}>
      <div className={styles.row}><b>{r.application_no}</b><span className={styles.pill}>{r.payment_status}</span></div>
      <p>{r.name} · +91 {r.phone} · {r.email}</p>
      <p>{r.service_name} · {inr(r.amount_paise)} · requested: {r.slot_label || "-"}</p>
      <div className={styles.grid3}>
        <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status">{APPT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        <select value={visit} onChange={(e) => setVisit(e.target.value)} aria-label="Confirmed slot"><option value="">No slot</option>{labels.map((l) => <option key={l} value={l}>{l}</option>)}</select>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note to applicant" aria-label="Note" />
      </div>
      <button className={styles.small} onClick={() => act({ action: "decision", appNo: r.application_no, appointmentStatus: st, visitDate: visit, adminNote: note }, "Saved")}>Save decision</button>
    </li>
  );
}

function ServiceRow({ s, act }) {
  const [f, setF] = useState({ id: s?.id, name: s?.name || "", fee: s ? s.fee_paise / 100 : 0, duration: s?.duration || "45 mins", description: s?.description || "", preparation: s?.preparation || "", active: s ? Boolean(Number(s.active)) : true });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  return (
    <li className={styles.item}>
      <div className={styles.grid3}>
        <input value={f.name} onChange={set("name")} placeholder="Service name" aria-label="Name" />
        <input type="number" min="0" value={f.fee} onChange={set("fee")} placeholder="Fee (₹)" aria-label="Fee in rupees" />
        <input value={f.duration} onChange={set("duration")} placeholder="Duration" aria-label="Duration" />
      </div>
      <textarea rows={2} value={f.description} onChange={set("description")} placeholder="Description" aria-label="Description" />
      <input value={f.preparation} onChange={set("preparation")} placeholder="Preparation instructions" aria-label="Preparation" />
      <div className={styles.row}>
        <label className={styles.chk}><input type="checkbox" checked={f.active} onChange={set("active")} /> Active</label>
        <button className={styles.small} onClick={() => act({ action: "service_save", service: f }, s ? "Service saved" : "Service added").then(() => !s && setF({ ...f, id: undefined, name: "", fee: 0, description: "", preparation: "" }))}>{s ? "Save" : "Add service"}</button>
      </div>
    </li>
  );
}

function SlotRow({ s, serviceId, act }) {
  const [f, setF] = useState({ id: s?.id, service_id: s?.service_id || serviceId, slot_date: s?.slot_date || "", start_time: s?.start_time || "10:00", end_time: s?.end_time || "11:00", capacity: s?.capacity ?? 4, active: s ? s.active : true });
  const [open, setOpen] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  return (
    <li className={styles.item}>
      <div className={styles.grid4}>
        <div><label>Date</label><input type="date" value={f.slot_date} onChange={set("slot_date")} aria-label="Date" /></div>
        <div><label>Start time</label><input type="time" value={f.start_time} onChange={set("start_time")} aria-label="Start time" /></div>
        <div><label>End time</label><input type="time" value={f.end_time} onChange={set("end_time")} aria-label="End time" /></div>
        <div><label>No. of slots</label><input type="number" min="0" value={f.capacity} onChange={set("capacity")} aria-label="Number of slots" /></div>
      </div>
      <div className={styles.row}>
        <label className={styles.chk}><input type="checkbox" checked={f.active} onChange={set("active")} /> Open for booking</label>
        <span>
          <button className={styles.small} onClick={() => act({ action: "slot_save", slot: f }, s ? "Slot saved" : "Slot added")}>{s ? "Save" : "Add slot"}</button>
          {s && <button className={`${styles.small} ${styles.danger}`} onClick={() => act({ action: "slot_delete", id: s.id }, s.booked ? "Slot closed (has bookings)" : "Slot deleted")}>Remove</button>}
        </span>
      </div>
      {s && (
        <div>
          <button type="button" className={styles.link} onClick={() => setOpen(!open)} aria-expanded={open}>
            {s.booked} of {s.capacity} booked · {s.remaining} left {open ? "▲" : "▼"}
          </button>
          {open && (s.bookings.length ? (
            <div className={styles.scroll}><table><thead><tr><th>Application</th><th>Name</th><th>Phone</th><th>Status</th></tr></thead>
              <tbody>{s.bookings.map((b) => <tr key={b.id}><td>{b.application_no}</td><td>{b.name}</td><td>+91 {b.phone}</td><td>{b.status}</td></tr>)}</tbody></table></div>
          ) : <p className={styles.muted}>No bookings yet.</p>)}
        </div>
      )}
    </li>
  );
}

function SlotsTab({ services, slots, act }) {
  const [sid, setSid] = useState(services[0]?.id ? String(services[0].id) : "");
  const mine = slots.filter((s) => String(s.service_id) === sid);
  const legacy = slots.filter((s) => !s.service_id);
  const svc = services.find((x) => String(x.id) === sid);
  const total = mine.reduce((n, s) => n + s.capacity, 0), booked = mine.reduce((n, s) => n + s.booked, 0);
  return (
    <ul className={styles.list}>
      <li>
        <label htmlFor="svcpick">Service</label>
        <select id="svcpick" value={sid} onChange={(e) => setSid(e.target.value)}>
          {services.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </li>
      {svc && <>
        <p className={styles.muted}>{svc.name}: {mine.length} slot{mine.length === 1 ? "" : "s"} · {booked} of {total} places booked</p>
        <h3>Add a slot for {svc.name}</h3>
        <SlotRow key={`new-${sid}`} serviceId={Number(sid)} act={act} />
        <h3>Slots for {svc.name}</h3>
        {!mine.length && <li className={styles.muted}>No slots added for this service yet.</li>}
        {mine.map((s) => <SlotRow key={`${s.id}-${s.capacity}-${s.active}-${s.slot_date}-${s.start_time}-${s.booked}`} s={s} serviceId={Number(sid)} act={act} />)}
      </>}
      {legacy.length > 0 && <>
        <h3>Older slots (no service assigned)</h3>
        <p className={styles.muted}>Pick the service above, then press Save on a slot to assign it to that service.</p>
        {legacy.map((s) => <SlotRow key={`${s.id}-${s.capacity}-${s.active}-${s.slot_date}-${s.booked}`} s={s} serviceId={Number(sid)} act={act} />)}
      </>}
    </ul>
  );
}

function DbViewer({ tables }) {
  const [name, setName] = useState("");
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState("");
  async function open(t) {
    setName(t); setErr("");
    const d = await fetch(`/api/admin?table=${t}`).then((r) => r.json());
    if (d.error) { setErr(d.error); setRows([]); } else setRows(d.rows);
  }
  const cols = rows[0] ? Object.keys(rows[0]) : [];
  return (
    <div>
      <p className={styles.muted}>Read-only view of the stored data (latest 200 rows per table). Password hashes are hidden.</p>
      <div className={styles.chips}>{tables.map((t) => <button key={t.name} className={name === t.name ? styles.chipOn : styles.chip} onClick={() => open(t.name)}>{t.name} ({t.count})</button>)}</div>
      {err && <p className={styles.err}>{err}</p>}
      {name && !rows.length && !err && <p className={styles.muted}>No rows in {name}.</p>}
      {rows.length > 0 && (
        <div className={styles.scroll}><table><thead><tr>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{cols.map((c) => <td key={c}>{String(r[c] ?? "")}</td>)}</tr>)}</tbody></table></div>
      )}
    </div>
  );
}

export default function AdminPortal() {
  const [view, setView] = useState("loading");
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("Registrations");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/admin", { cache: "no-store" });
    if (r.status === 401 || r.status === 403) return setView("login");
    setData(await r.json()); setView("ok");
  }, []);
  useEffect(() => { load(); }, [load]);

  async function act(body, ok) {
    try { await post("/api/admin", body); setMsg(ok); await load(); }
    catch (e) { setMsg(`Error: ${e.message}`); }
  }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); setView("login"); setData(null); }

  if (view === "loading") return <div className={styles.page}><p className={styles.muted}>Loading…</p></div>;
  if (view === "login") return <div className={styles.page}><Login onDone={load} /></div>;

  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <span><b>{data.admin.id}</b> · {data.dbEngine}</span>
        <button className={styles.ghost} onClick={logout}><LogOut size={15} /> Log out</button>
      </div>
      <div className={styles.tabs} role="tablist">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? styles.tabOn : ""} onClick={() => { setTab(t); setMsg(""); }}>{t}</button>)}
      </div>
      {msg && <p className={msg.startsWith("Error") ? styles.err : styles.okMsg} role="status">{msg}</p>}

      {tab === "Registrations" && (
        <ul className={styles.list}>
          {!data.registrations.length && <li className={styles.muted}>No registrations yet.</li>}
          {data.registrations.map((r) => <RegRow key={`${r.id}-${r.appointment_status}-${r.visit_date}`} r={r} slots={data.slots} act={act} />)}
        </ul>
      )}
      {tab === "Services" && (
        <ul className={styles.list}>
          <h3>Add a service</h3><ServiceRow key="new" act={act} />
          <h3>Existing services</h3>
          {data.services.map((s) => <ServiceRow key={`${s.id}-${s.fee_paise}-${s.name}`} s={s} act={act} />)}
        </ul>
      )}
      {tab === "Slots" && (
        <SlotsTab services={data.services} slots={data.slots} act={act} />
      )}
      {tab === "Database" && <DbViewer tables={data.tables} />}
      {tab === "Users" && (
        <ul className={styles.list}>
          {data.users.map((u) => (
            <li key={u.id} className={styles.item}>
              <div className={styles.row}><span><b>{u.role === "admin" ? u.email : `+91 ${u.phone}`}</b> · {u.role}{u.role !== "admin" && u.email && !u.email.endsWith("@phone.motionx") ? ` · ${u.email}` : ""}</span>
                {u.role !== "admin" && <button className={styles.small} onClick={() => act({ action: "user_access", userId: u.id, isActive: !(Number(u.is_active) || u.is_active === true) }, "Updated")}>{(Number(u.is_active) || u.is_active === true) ? "Disable" : "Enable"}</button>}</div>
            </li>
          ))}
        </ul>
      )}
      {tab === "Audit" && (
        <div className={styles.scroll}><table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
          <tbody>{data.auditLogs.map((a) => <tr key={a.id}><td>{String(a.created_at)}</td><td>{a.actor_email}</td><td>{a.action}</td><td>{a.target}</td><td>{a.details}</td></tr>)}</tbody></table></div>
      )}
    </div>
  );
}
