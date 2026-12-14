"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Mail } from "lucide-react";
import { terms } from "./terms";
import styles from "./portal.module.css";

const inr = (p) => (p ? `₹${(p / 100).toLocaleString("en-IN")}` : "Free");

export default function NewRegistration({ user, onVerified }) {
  const router = useRouter();
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [f, setF] = useState({ name: user.name || "", email: user.email || "", address: "", serviceId: "", slotId: "", terms: false });
  const [emailOtp, setEmailOtp] = useState("");
  const [emailStep, setEmailStep] = useState(user.emailVerified ? "done" : "idle"); // idle | sent | done
  const [demo, setDemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showTerms, setShowTerms] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const service = services.find((s) => String(s.id) === f.serviceId);

  useEffect(() => {
    fetch("/api/services").then((r) => r.json()).then((d) => setServices(d.services || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setSlots([]);
    if (!f.serviceId) return;
    fetch(`/api/slots?serviceId=${f.serviceId}`).then((r) => r.json()).then((d) => setSlots(d.slots || [])).catch(() => {});
  }, [f.serviceId]);

  async function post(url, body) {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Something went wrong.");
    return d;
  }

  async function sendEmailOtp() {
    setErr(""); setBusy(true);
    try { const d = await post("/api/auth/email/send", { email: f.email }); setEmailStep("sent"); setDemo(d.demoOtp || ""); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  async function verifyEmail() {
    setErr(""); setBusy(true);
    try { await post("/api/auth/email/verify", { email: f.email, otp: emailOtp }); setEmailStep("done"); setDemo(""); onVerified(); }
    catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  async function submit(e) {
    e.preventDefault(); setErr("");
    if (emailStep !== "done") return setErr("Please verify your email address first.");
    setBusy(true);
    try {
      const d = await post("/api/register", { name: f.name, address: f.address, serviceId: f.serviceId, slotId: f.slotId, termsAccepted: f.terms });
      router.push(d.free ? `/registration/success?no=${encodeURIComponent(d.applicationNo)}` : `/registration/payment?id=${d.registrationId}`);
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  return (
    <form className={styles.card} onSubmit={submit}>
      <h2>New registration</h2>

      <label htmlFor="n">Full name</label>
      <input id="n" value={f.name} onChange={set("name")} required autoComplete="name" />

      <label htmlFor="e">Email address</label>
      <div className={styles.inline}>
        <input id="e" type="email" value={f.email} onChange={(ev) => { setF({ ...f, email: ev.target.value }); if (emailStep !== "idle") setEmailStep("idle"); }} readOnly={user.emailVerified} required autoComplete="email" />
        {emailStep === "done"
          ? <span className={styles.ok}><BadgeCheck size={16} /> Verified</span>
          : <button type="button" className={styles.small} onClick={sendEmailOtp} disabled={busy || !f.email}><Mail size={14} /> {emailStep === "sent" ? "Resend" : "Verify"}</button>}
      </div>
      {emailStep === "sent" && (
        <div className={styles.inline}>
          <input inputMode="numeric" maxLength={6} placeholder="6-digit code from your email" value={emailOtp} onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ""))} />
          <button type="button" className={styles.small} onClick={verifyEmail} disabled={busy || emailOtp.length !== 6}>Confirm</button>
        </div>
      )}
      {demo && <p className={styles.demo}>Demo mode (no email key set): your code is <b>{demo}</b></p>}

      <label htmlFor="a">Address</label>
      <textarea id="a" rows={2} value={f.address} onChange={set("address")} required autoComplete="street-address" />

      <label htmlFor="s">Service</label>
      <select id="s" value={f.serviceId} onChange={(e) => setF({ ...f, serviceId: e.target.value, slotId: "" })} required>
        <option value="">Select a service</option>
        {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {inr(s.fee_paise)}</option>)}
      </select>
      {service && (
        <div className={styles.svc}>
          <b>{inr(service.fee_paise)}</b> · {service.duration}
          <p>{service.description}</p>
          {service.preparation && <p><i>Preparation:</i> {service.preparation}</p>}
        </div>
      )}

      <label htmlFor="sl">Preferred slot</label>
      <select id="sl" value={f.slotId} onChange={set("slotId")} required>
        <option value="">{!f.serviceId ? "Choose a service first" : slots.length ? "Select a slot" : "No slots open for this service"}</option>
        {slots.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.remaining} left)</option>)}
      </select>
      <p className={styles.hint}>The lab confirms your slot after reviewing the request.</p>

      <label className={styles.tick}>
        <input type="checkbox" checked={f.terms} onChange={set("terms")} required />
        <span>I agree to the <button type="button" className={styles.link} onClick={() => setShowTerms(!showTerms)}>terms and conditions</button></span>
      </label>
      {showTerms && <ul className={styles.terms}>{terms.map((t) => <li key={t}>{t}</li>)}</ul>}

      {err && <p className={styles.err} role="alert">{err}</p>}
      <button className={styles.btn} disabled={busy || !f.terms}>{busy ? "Please wait…" : service?.fee_paise === 0 ? "Register" : "Continue to payment"}</button>
    </form>
  );
}
