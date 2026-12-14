"use client";
import { useState } from "react";
import { Phone, ShieldCheck } from "lucide-react";
import styles from "./portal.module.css";

export default function PhoneLogin({ onDone }) {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [sent, setSent] = useState(false);
  const [demo, setDemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function call(url, body) {
    setErr(""); setBusy(true);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Something went wrong.");
      return d;
    } catch (e) { setErr(e.message); return null; } finally { setBusy(false); }
  }

  async function send(e) {
    e?.preventDefault();
    const d = await call("/api/auth/phone/send", { phone });
    if (d) { setSent(true); setOtp(""); setDemo(d.demoOtp || ""); }
  }
  async function verify(e) {
    e.preventDefault();
    const d = await call("/api/auth/phone/verify", { phone, otp });
    if (d) onDone();
  }

  return (
    <div className={`${styles.card} ${styles.login}`}>
      <h2>Log in with your phone</h2>
      <p className={styles.muted}>Enter your mobile number. We will send a 6-digit OTP. New numbers are registered automatically.</p>
      {!sent ? (
        <form onSubmit={send}>
          <label htmlFor="ph">Mobile number</label>
          <div className={styles.phoneRow}><span>+91</span>
            <input id="ph" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} required /></div>
          {err && <p className={styles.err} role="alert">{err}</p>}
          <button className={styles.btn} disabled={busy || phone.length !== 10}><Phone size={16} /> {busy ? "Sending…" : "Send OTP"}</button>
        </form>
      ) : (
        <form onSubmit={verify}>
          <label htmlFor="otp">Enter OTP sent to +91 {phone}</label>
          <input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6-digit OTP" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} required />
          {demo && <p className={styles.demo}>Demo mode (no SMS key set): your OTP is <b>{demo}</b></p>}
          {err && <p className={styles.err} role="alert">{err}</p>}
          <button className={styles.btn} disabled={busy || otp.length !== 6}><ShieldCheck size={16} /> {busy ? "Checking…" : "Verify & log in"}</button>
          <button type="button" className={styles.link} onClick={() => { setSent(false); setErr(""); }}>Change number</button>
          <button type="button" className={styles.link} onClick={send} disabled={busy}>Resend OTP</button>
        </form>
      )}
    </div>
  );
}
