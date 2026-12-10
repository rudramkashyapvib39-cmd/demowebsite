"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Check,
  X,
  CalendarClock,
  FileDown,
  Database,
  Download,
  UserCheck,
  CheckCheck,
} from "lucide-react";
import styles from "./admin.module.css";

function fmtDate(iso) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

function fmtInr(paise) {
  if (!paise) return "Free";
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}

export default function AdminPortal() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("registrations"); // registrations | services | users | audit
  const [filterStatus, setFilterStatus] = useState("all");
  const [search, setSearch] = useState("");

  const [busyId, setBusyId] = useState("");
  const [visitInputs, setVisitInputs] = useState({});
  const [noteInputs, setNoteInputs] = useState({});
  const [svcFeeInputs, setSvcFeeInputs] = useState({});
  const [svcDescInputs, setSvcDescInputs] = useState({});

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
      const reg = data.registrations.find((r) => r.application_no === appNo);
      const visitDate = visitInputs[appNo] ?? reg?.visit_date ?? reg?.preferred_slot_1 ?? "";
      const adminNote = noteInputs[appNo] ?? reg?.admin_note ?? "";
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "appointment",
          appNo,
          appointmentStatus,
          visitDate,
          adminNote,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to update appointment.");
      await load();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusyId("");
    }
  }

  async function saveService(svc) {
    setBusyId(`svc_${svc.id}`);
    try {
      const feeInr = Number(svcFeeInputs[svc.id] ?? svc.fee_paise / 100);
      const description = svcDescInputs[svc.id] ?? svc.description;
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "service", id: svc.id, fee_inr: feeInr, description }),
      });
      if (!r.ok) throw new Error("Could not update service.");
      await load();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusyId("");
    }
  }

  async function toggleServiceActive(svc) {
    setBusyId(`svc_${svc.id}`);
    try {
      await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "service", id: svc.id, active: !svc.active }),
      });
      await load();
    } finally {
      setBusyId("");
    }
  }

  async function updateUser(u, patch) {
    setBusyId(`usr_${u.id}`);
    try {
      const r = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "user", userId: u.id, ...patch }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Failed to update user.");
      await load();
    } catch (x) {
      alert(x.message);
    } finally {
      setBusyId("");
    }
  }

  function exportCsv() {
    if (!data?.registrations?.length) return;
    const cols = [
      "application_no",
      "name",
      "email",
      "phone",
      "service_name",
      "amount_inr",
      "status",
      "payment_status",
      "payment_id",
      "preferred_slot_1",
      "preferred_slot_2",
      "appointment_status",
      "visit_date",
      "approved_by",
      "approved_at",
      "admin_note",
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = data.registrations.map((r) =>
      [
        r.application_no,
        r.name,
        r.email,
        r.phone,
        r.service_name,
        (r.amount_paise / 100).toFixed(2),
        r.status,
        r.payment_status,
        r.payment_id,
        r.preferred_slot_1,
        r.preferred_slot_2,
        r.appointment_status,
        r.visit_date,
        r.approved_by,
        r.approved_at,
        r.admin_note,
      ]
        .map(esc)
        .join(",")
    );
    const csv = [cols.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `motionx-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredRegs = useMemo(() => {
    if (!data?.registrations) return [];
    const q = search.trim().toLowerCase();
    return data.registrations.filter((r) => {
      if (filterStatus !== "all" && r.appointment_status !== filterStatus) return false;
      if (!q) return true;
      return (
        r.application_no.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.service_name.toLowerCase().includes(q)
      );
    });
  }, [data, filterStatus, search]);

  if (err) {
    return (
      <div className={styles.wrap}>
        <div className={styles.panel}>
          <h2><ShieldAlert size={20} style={{ verticalAlign: "text-bottom" }} /> Administrator Access Required</h2>
          <p>{err}</p>
          <p className={styles.muted}>
            Sign in with an administrator Gmail listed in <code>rudram@gmail.com</code> inside <code>.env.local</code> (or assigned the <code>admin</code> role in SQL).
          </p>
          <Link href="/login?next=/admin" className={styles.btn}>Go to Login Portal</Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className={styles.wrap}><div className={styles.panel}><p>Loading administrator workspace…</p></div></div>;
  }

  const confirmedRegs = data.registrations.filter((r) => r.status === "confirmed" || r.status === "completed");
  const totalRevenuePaise = data.registrations
    .filter((r) => r.payment_status === "paid")
    .reduce((acc, r) => acc + (r.amount_paise || 0), 0);
  const pendingReview = data.registrations.filter((r) => r.appointment_status === "awaiting_review").length;
  const approvedCount = data.registrations.filter((r) => r.appointment_status === "approved").length;

  return (
    <div className={styles.wrap}>
      <div className={styles.dbBar}>
        <span><Database size={15} /> Active Database: <b>{data.dbEngine}</b></span>
        <button type="button" className={styles.exportBtn} onClick={exportCsv}>
          <Download size={14} /> Export CSV Report
        </button>
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}><span>Total Registrations</span><b>{data.registrations.length}</b></div>
        <div className={styles.stat}><span>Confirmed / Completed</span><b>{confirmedRegs.length}</b></div>
        <div className={styles.stat}><span>Verified Revenue</span><b>{fmtInr(totalRevenuePaise)}</b></div>
        <div className={styles.stat}><span>Awaiting Approval</span><b>{pendingReview}</b></div>
        <div className={styles.stat}><span>Approved Slots</span><b>{approvedCount}</b></div>
        <div className={styles.stat}><span>Registered Users</span><b>{data.users?.length || 0}</b></div>
      </div>

      <div className={styles.tabs} role="tablist">
        <button type="button" className={tab === "registrations" ? styles.activeTab : ""} onClick={() => setTab("registrations")}>
          Registrations &amp; Approvals ({data.registrations.length})
        </button>
        <button type="button" className={tab === "services" ? styles.activeTab : ""} onClick={() => setTab("services")}>
          Services &amp; Pricing ({data.services.length})
        </button>
        <button type="button" className={tab === "users" ? styles.activeTab : ""} onClick={() => setTab("users")}>
          Users ({data.users?.length || 0})
        </button>
        <button type="button" className={tab === "audit" ? styles.activeTab : ""} onClick={() => setTab("audit")}>
          Audit Logs ({data.auditLogs.length})
        </button>
      </div>

      {tab === "registrations" && (
        <section className={styles.panel}>
          <div className={styles.filterBar}>
            <h2>Approval Details &amp; Registration Queue</h2>
            <div className={styles.filterControls}>
              <input
                type="search"
                placeholder="Search ID, name, Gmail, service…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">All Approval States</option>
                <option value="awaiting_review">Awaiting Review</option>
                <option value="approved">Approved</option>
                <option value="alternative_offered">Alternative Offered</option>
                <option value="rejected">Rejected</option>
                <option value="checked_in">Checked In</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>

          {!filteredRegs.length ? (
            <p className={styles.muted}>No matching registrations found.</p>
          ) : (
            <div className={styles.list}>
              {filteredRegs.map((reg) => (
                <article key={reg.application_no} className={styles.item}>
                  <div className={styles.detailsCol}>
                    <div className={styles.itemHeader}>
                      <strong>{reg.application_no}</strong>
                      <span className={`${styles.badge} ${styles[`st_${reg.appointment_status}`] || ""}`}>
                        {reg.appointment_status.replace(/_/g, " ")}
                      </span>
                      <span className={styles.badgeSoft}>Reg: {reg.status}</span>
                    </div>

                    <p className={styles.primaryLine}>
                      <b>{reg.name}</b> · {reg.email} · {reg.phone}
                    </p>
                    <p className={styles.muted}>Address: {reg.address}</p>

                    <div className={styles.detailGrid}>
                      <div>
                        <span className={styles.lbl}>Service &amp; Charges</span>
                        <p>{reg.service_name} (<b>{fmtInr(reg.amount_paise)}</b>)</p>
                      </div>
                      <div>
                        <span className={styles.lbl}>Payment Verification</span>
                        <p>
                          Status: <b>{String(reg.payment_status || "pending").toUpperCase()}</b>
                          {reg.payment_id ? ` · Ref: ${reg.payment_id}` : ""}
                        </p>
                      </div>
                      <div>
                        <span className={styles.lbl}>Preferred Appointment Slots</span>
                        <p>
                          1: {reg.preferred_slot_1}
                          {reg.preferred_slot_2 ? ` | 2: ${reg.preferred_slot_2}` : ""}
                        </p>
                      </div>
                      <div>
                        <span className={styles.lbl}>Approval Record</span>
                        <p>
                          {reg.approved_by ? (
                            <>
                              By <b>{reg.approved_by}</b> ({fmtDate(reg.approved_at)}) · Confirmed: <b>{reg.visit_date || "-"}</b>
                            </>
                          ) : (
                            "Not yet reviewed by an administrator"
                          )}
                        </p>
                      </div>
                    </div>

                    <p className={styles.muted}>
                      Submitted: {fmtDate(reg.created_at)} · Terms: {reg.terms_version} ({fmtDate(reg.terms_accepted_at)})
                    </p>
                  </div>

                  <div className={styles.controls}>
                    <label className={styles.ctrlLbl}>Confirmed Visit Date / Slot</label>
                    <input
                      type="text"
                      placeholder="e.g. 2026-12-15 10:00 AM - 11:00 AM"
                      value={visitInputs[reg.application_no] ?? reg.visit_date ?? reg.preferred_slot_1 ?? ""}
                      onChange={(e) => setVisitInputs({ ...visitInputs, [reg.application_no]: e.target.value })}
                    />
                    <label className={styles.ctrlLbl}>Administrator Note / Reason</label>
                    <input
                      type="text"
                      placeholder="Optional approval note or rejection reason"
                      value={noteInputs[reg.application_no] ?? reg.admin_note ?? ""}
                      onChange={(e) => setNoteInputs({ ...noteInputs, [reg.application_no]: e.target.value })}
                    />
                    <div className={styles.btnGroup}>
                      <button type="button" disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "approved")}>
                        <Check size={14} /> Approve
                      </button>
                      <button type="button" className={styles.altBtn} disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "alternative_offered")}>
                        <CalendarClock size={14} /> Propose Alt
                      </button>
                      <button type="button" className={styles.danger} disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "rejected")}>
                        <X size={14} /> Reject
                      </button>
                      <button type="button" className={styles.ghostAction} disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "checked_in")}>
                        <UserCheck size={14} /> Check In
                      </button>
                      <button type="button" className={styles.ghostAction} disabled={busyId === reg.application_no} onClick={() => decide(reg.application_no, "completed")}>
                        <CheckCheck size={14} /> Complete
                      </button>
                      {(reg.status === "confirmed" || reg.status === "completed") && (
                        <a href={`/api/documents/${encodeURIComponent(reg.application_no)}`} className={styles.pdfBtn}>
                          <FileDown size={14} /> PDF
                        </a>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "services" && (
        <section className={styles.panel}>
          <h2>Service Catalogue &amp; Server Pricing</h2>
          <p className={styles.muted}>Changes update the database immediately; existing historical orders retain their price snapshot.</p>
          <div className={styles.list} style={{ marginTop: 14 }}>
            {data.services.map((svc) => (
              <div key={svc.id} className={styles.svcRow}>
                <div>
                  <strong>{svc.name}</strong> ({svc.active ? "Active" : "Inactive"})
                  <textarea
                    rows={2}
                    value={svcDescInputs[svc.id] ?? svc.description}
                    onChange={(e) => setSvcDescInputs({ ...svcDescInputs, [svc.id]: e.target.value })}
                  />
                </div>
                <div className={styles.svcRight}>
                  <label className={styles.ctrlLbl}>Price (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={svcFeeInputs[svc.id] ?? svc.fee_paise / 100}
                    onChange={(e) => setSvcFeeInputs({ ...svcFeeInputs, [svc.id]: e.target.value })}
                  />
                  <div className={styles.btnGroup}>
                    <button type="button" disabled={busyId === `svc_${svc.id}`} onClick={() => saveService(svc)}>
                      Save Changes
                    </button>
                    <button type="button" className={styles.ghostAction} disabled={busyId === `svc_${svc.id}`} onClick={() => toggleServiceActive(svc)}>
                      {svc.active ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "users" && (
        <section className={styles.panel}>
          <h2>Registered Accounts</h2>
          {!data.users?.length ? (
            <p className={styles.muted}>No users registered yet.</p>
          ) : (
            <div className={styles.audit}>
              {data.users.map((u) => (
                <div key={u.id} className={styles.auditRow}>
                  <div>
                    <b>{u.name}</b> ({u.email}) · Role: <b>{u.role}</b> · Status: <b>{u.is_active ? "Active" : "Disabled"}</b>
                    <span className={styles.muted} style={{ display: "block" }}>Created: {fmtDate(u.created_at)}</span>
                  </div>
                  <div className={styles.btnGroup}>
                    <button
                      type="button"
                      className={styles.ghostAction}
                      disabled={busyId === `usr_${u.id}`}
                      onClick={() => updateUser(u, { role: u.role === "admin" ? "user" : "admin" })}
                    >
                      {u.role === "admin" ? "Set User" : "Make Admin"}
                    </button>
                    <button
                      type="button"
                      className={u.is_active ? styles.danger : ""}
                      disabled={busyId === `usr_${u.id}`}
                      onClick={() => updateUser(u, { isActive: !u.is_active })}
                    >
                      {u.is_active ? "Disable" : "Enable"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "audit" && (
        <section className={styles.panel}>
          <h2>Security &amp; Administrative Audit Logs</h2>
          {!data.auditLogs.length ? (
            <p className={styles.muted}>No audit events logged yet.</p>
          ) : (
            <div className={styles.audit}>
              {data.auditLogs.map((a) => (
                <div key={a.id} className={styles.auditRow}>
                  <span>
                    <b>{a.action}</b> · {a.actor_email} → {a.target}
                  </span>
                  <span className={styles.muted}>
                    {a.details} · {fmtDate(a.created_at)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
