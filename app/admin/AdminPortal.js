"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, Check, X, CalendarClock } from "lucide-react";
import styles from "./admin.module.css";

export default function AdminPortal() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [busyId, setBusyId] = useState("");
  const [visitInputs, setVisitInputs] = useState({});
  const [noteInputs, setNoteInputs] = useState({});

  async function load() {
    setErr("");
    try {
      const r = await fetch("/api/admin");
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Access denied.");
      setData(d);
    } catch (x) {
      setErr(x.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function decide(appNo, appointmentStatus) {
    setBusyId(appNo);
    try {
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "appointment",
          appNo,
          appointmentStatus,
          visitDate: visitInputs[appNo] || "",
          adminNote: noteInputs[appNo] || "",
        }),
      });
      if (!r.ok) throw new Error("Failed to update appointment.");
      await load();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusyId("");
    }
  }

  if (err) {
    return (
      <div className={styles.wrap}>
        <div className={styles.panel}>
          <h2><ShieldAlert size={20} style={{ verticalAlign: "text-bottom" }} /> Administrator Access Required</h2>
          <p>{err}</p>
          <p className={styles.muted}>Sign in with an administrator email listed in <code>ADMIN_EMAILS</code> inside <code>.env.local</code>.</p>
          <Link href="/login?next=/admin" className={styles.btn}>Go to Login Portal</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className={styles.wrap}><div className={styles.panel}><p>Loading admin dashboard…</p></div></div>;
  }

  const confirmedCount = data.registrations.filter((r) => r.status === "confirmed").length;
  const pendingReview = data.registrations.filter((r) => r.appointment_status === "awaiting_review").length;

  return (
    <div className={styles.wrap}>
      <div className={styles.stats}>
        <div className={styles.stat}><span>Total Registrations</span><b>{data.registrations.length}</b></div>
        <div className={styles.stat}><span>Confirmed / Paid</span><b>{confirmedCount}</b></div>
        <div className={styles.stat}><span>Awaiting Review</span><b>{pendingReview}</b></div>
        <div className={styles.stat}><span>Active Services</span><b>{data.services.length}</b></div>
      </div>

      <section className={styles.panel}>
        <h2>Registrations &amp; Appointment Approvals</h2>
        {!data.registrations.length ? (
          <p className={styles.muted}>No registrations recorded yet.</p>
        ) : (
          <div className={styles.list}>
            {data.registrations.map((reg) => (
              <div key={reg.application_no} className={styles.item}>
                <div>
                  <strong>{reg.application_no}</strong> — {reg.name} ({reg.email})
                  <p className={styles.muted}>
                    Service: <b>{reg.service_name}</b> · Status: <b>{reg.status}</b> · Appointment: <b>{reg.appointment_status}</b>
                  </p>
                  <p className={styles.muted}>
                    Preferred 1: {reg.preferred_slot_1} {reg.preferred_slot_2 ? `| Preferred 2: ${reg.preferred_slot_2}` : ""}
                  </p>
                </div>
                <div className={styles.controls}>
                  <input
                    type="text"
                    placeholder="Confirmed date/slot (e.g. 15 Dec, 10 AM)"
                    value={visitInputs[reg.application_no] ?? reg.visit_date ?? ""}
                    onChange={(e) => setVisitInputs({ ...visitInputs, [reg.application_no]: e.target.value })}
                  />
                  <input
                    type="text"
                    placeholder="Admin note"
                    value={noteInputs[reg.application_no] ?? reg.admin_note ?? ""}
                    onChange={(e) => setNoteInputs({ ...noteInputs, [reg.application_no]: e.target.value })}
                  />
                  <div className={styles.btnGroup}>
                    <button type="button" disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "approved")}>
                      <Check size={14} /> Approve
                    </button>
                    <button type="button" disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "alternative_offered")}>
                      <CalendarClock size={14} /> Propose Alt
                    </button>
                    <button type="button" className={styles.danger} disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "rejected")}>
                      <X size={14} /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={styles.panel} style={{ marginTop: 24 }}>
        <h2>Recent Security &amp; Audit Logs</h2>
        {!data.auditLogs.length ? (
          <p className={styles.muted}>No audit events logged yet.</p>
        ) : (
          <div className={styles.audit}>
            {data.auditLogs.slice(0, 20).map((a) => (
              <div key={a.id} className={styles.auditRow}>
                <span><b>{a.action}</b> · {a.actor_email} → {a.target}</span>
                <span className={styles.muted}>{a.details}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
