import Link from "next/link";
import { FileDown } from "lucide-react";
import styles from "./portal.module.css";

const apptLabel = { awaiting_review: "Awaiting review", approved: "Approved", alternative_offered: "New slot offered", rejected: "Rejected", checked_in: "Checked in", completed: "Completed" };
const payLabel = { paid: "Paid", free: "Free", pending: "Payment pending", created: "Payment pending" };

export default function MyRegistrations({ registrations }) {
  return (
    <section className={styles.card}>
      <h2>Your registrations</h2>
      {!registrations.length && <p className={styles.muted}>No registrations yet. Use the form to book a service.</p>}
      <ul className={styles.list}>
        {registrations.map((r) => {
          const paid = r.payment_status === "paid" || r.payment_status === "free";
          return (
            <li key={r.id} className={styles.item}>
              <div className={styles.row}><b>{r.service_name}</b><span className={`${styles.pill} ${styles[r.appointment_status] || ""}`}>{apptLabel[r.appointment_status] || r.appointment_status}</span></div>
              <p className={styles.muted}>ID: {r.application_no}</p>
              <p>Requested slot: {r.slot_label || "-"}</p>
              {r.visit_date && <p><b>Confirmed visit:</b> {r.visit_date}</p>}
              {r.admin_note && <p className={styles.muted}>Note: {r.admin_note}</p>}
              <div className={styles.row}>
                <span className={paid ? styles.ok : styles.warn}>{payLabel[r.payment_status] || r.payment_status} · {r.amount_paise ? `₹${(r.amount_paise / 100).toLocaleString("en-IN")}` : "Free"}</span>
                {paid
                  ? <a className={styles.small} href={`/api/documents/${r.application_no}`}><FileDown size={14} /> Certificate</a>
                  : <Link className={styles.small} href={`/registration/payment?id=${r.id}`}>Pay now</Link>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
