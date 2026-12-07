"use client";
import { useEffect, useState } from "react";
import { RefreshCw, FileDown, Shield } from "lucide-react";
import styles from "../registration.module.css";

export default function TrackForm() {
  const [cap, setCap] = useState(null);
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch("/api/captcha")
      .then((r) => r.json())
      .then(setCap)
      .catch(() => setErr("Security CAPTCHA unavailable"));

  useEffect(() => {
    load();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setRes(null);
    setBusy(true);
    const f = Object.fromEntries(new FormData(e.target));
    try {
      const r = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackId: f.trackId, answer: f.answer, token: cap?.token }),
      });
      const d = await r.json();
      if (r.ok) setRes(d);
      else setErr(d.error || "Something went wrong");
    } catch {
      setErr("Unable to verify tracking request.");
    } finally {
      setBusy(false);
      e.target.answer.value = "";
      load();
    }
  }

  return (
    <div className={styles.wrap}>
      <form className={styles.panel} onSubmit={submit}>
        <h2>Track Your Registration</h2>
        <label htmlFor="trackId">Unique Registration ID</label>
        <input
          id="trackId"
          name="trackId"
          placeholder="MXL-2026-A8F3K92P"
          required
          autoCapitalize="characters"
        />

        <label htmlFor="answer"><Shield size={14} style={{ verticalAlign: "text-bottom" }} /> Enter the numbers shown in the CAPTCHA image</label>
        <div className={styles.cap}>
          {cap?.imageDataUrl ? (
            <img src={cap.imageDataUrl} alt="Numeric security CAPTCHA" className={styles.capImg} />
          ) : (
            <div className={styles.capImg} style={{ display: "grid", placeItems: "center" }}>Loading CAPTCHA…</div>
          )}
          <button type="button" onClick={load} aria-label="Refresh CAPTCHA">
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        <input
          id="answer"
          name="answer"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          placeholder="Enter the 6-digit number from the image"
          required
          style={{ marginTop: 12 }}
        />

        {err && <p className={styles.msg} role="alert">{err}</p>}
        <button className={styles.btn} disabled={busy || !cap}>
          {busy ? "Verifying…" : "Check Status"}
        </button>

        {res && (
          <div className={styles.res} aria-live="polite">
            <p><b>Registration ID:</b> {res.applicationNo}</p>
            <p><b>Applicant:</b> {res.name}</p>
            <p><b>Service:</b> {res.service}</p>
            <p><b>Registration Status:</b> {res.status}</p>
            <p><b>Payment Status:</b> {String(res.paymentStatus).toUpperCase()}</p>
            <p><b>Appointment Status:</b> {res.appointmentStatus}</p>
            <p><b>Confirmed Visit Date:</b> {res.visitDate}</p>
            {res.adminNote && <p><b>Lab Note:</b> {res.adminNote}</p>}
            {res.canDownloadPdf && res.pdfUrl && (
              <a href={res.pdfUrl} className={styles.secondaryBtn}>
                <FileDown size={16} /> Download Registration Confirmation PDF
              </a>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
