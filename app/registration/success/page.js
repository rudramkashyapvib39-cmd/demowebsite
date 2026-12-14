import Link from "next/link";
import { FileDown } from "lucide-react";
import PageHero from "../../../components/PageHero/PageHero";
import { getRegistrationByAppNo } from "../../../lib/store";
import { getSessionUser } from "../../../lib/security";
import { getSlot } from "../../../lib/members";
import styles from "../registration.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Registration complete – Motion Lab" };

export default async function SuccessPage({ searchParams }) {
  const { no } = await searchParams;
  const session = await getSessionUser();
  let reg = no ? await getRegistrationByAppNo(no) : null;
  if (reg && (!session || (reg.user_id !== session.uid && session.role !== "admin"))) reg = null; // owner only
  const slot = reg ? await getSlot(reg.preferred_slot_1) : null;
  const slotText = slot ? slot.label : reg?.preferred_slot_1;

  return (
    <>
      <PageHero
        title="Registration Confirmed"
        tag="Thank you."
        desc="Your unique Registration ID and PDF confirmation certificate are ready."
      />
      <div className={styles.wrap}>
        <div className={styles.panel}>
          <p>Your unique Registration ID:</p>
          <p className={styles.big}>{no || "-"}</p>
          {reg && (
            <div className={styles.review}>
              <p><b>Applicant:</b> {reg.name}</p>
              <p><b>Service:</b> {reg.service_name}</p>
              <p><b>Payment Status:</b> {String(reg.payment_status || reg.status).toUpperCase()}</p>
              <p><b>Requested Slot:</b> {slotText}</p>
              <p><b>Appointment Status:</b> {reg.appointment_status}</p>
            </div>
          )}
          <p style={{ marginTop: 14 }}>
            Save your Registration ID. You can download your official Registration Confirmation Certificate PDF below or anytime from your Account Portal.
          </p>
          {no && (
            <a href={`/api/documents/${encodeURIComponent(no)}`} className={styles.btn}>
              <FileDown size={18} /> Download Confirmation Certificate (PDF)
            </a>
          )}
          <Link className={styles.secondaryBtn} href="/registration">
            View My Registrations
          </Link>
        </div>
      </div>
    </>
  );
}
