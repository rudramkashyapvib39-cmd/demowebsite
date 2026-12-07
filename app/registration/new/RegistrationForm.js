"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock, CheckCircle2 } from "lucide-react";
import styles from "../registration.module.css";

const DRAFT_KEY = "motionx_reg_draft";

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const preService = params.get("serviceId") || "";

  const [services, setServices] = useState([]);
  const [user, setUser] = useState(null);
  const [checkingUser, setCheckingUser] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [serviceId, setServiceId] = useState(preService);
  const [preferredSlot1, setPreferredSlot1] = useState("2026-12-15 10:00 AM - 11:00 AM");
  const [preferredSlot2, setPreferredSlot2] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => setServices(d.services || []))
      .catch(() => setServices([]));

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user || null);
        if (d.user) {
          setName((prev) => prev || d.user.name || "");
          setEmail((prev) => prev || d.user.email || "");
        }
      })
      .catch(() => setUser(null))
      .finally(() => setCheckingUser(false));

    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (saved) {
        const draft = JSON.parse(saved);
        if (draft.name) setName(draft.name);
        if (draft.phone) setPhone(draft.phone);
        if (draft.email) setEmail(draft.email);
        if (draft.address) setAddress(draft.address);
        if (draft.serviceId && !preService) setServiceId(draft.serviceId);
        if (draft.preferredSlot1) setPreferredSlot1(draft.preferredSlot1);
        if (draft.preferredSlot2) setPreferredSlot2(draft.preferredSlot2);
      }
    } catch {}
  }, [preService]);

  const selectedService = services.find((s) => String(s.id) === String(serviceId));

  async function submit(e) {
    e.preventDefault();
    setErr("");

    // If user is not logged in, preserve form draft and automatically redirect to login/signup
    if (!user) {
      try {
        sessionStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ name, phone, email, address, serviceId, preferredSlot1, preferredSlot2 })
        );
      } catch {}
      router.push("/login?next=/registration/new");
      return;
    }

    if (!termsAccepted) {
      setErr("Please review and accept the MotionX Lab terms & conditions.");
      return;
    }

    setBusy(true);
    try {
      const r = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          address,
          serviceId,
          preferredSlot1,
          preferredSlot2,
          termsAccepted,
        }),
      });
      const d = await r.json();
      if (r.status === 401 || d.requiresAuth) {
        try {
          sessionStorage.setItem(
            DRAFT_KEY,
            JSON.stringify({ name, phone, email, address, serviceId, preferredSlot1, preferredSlot2 })
          );
        } catch {}
        router.push("/login?next=/registration/new");
        return;
      }
      if (!r.ok) throw new Error(d.error || "Could not submit registration.");
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {}
      router.push(
        d.free
          ? `/registration/success?no=${encodeURIComponent(d.applicationNo)}`
          : `/registration/payment?id=${encodeURIComponent(d.registrationId)}`
      );
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <form className={styles.panel} onSubmit={submit}>
        <div className={styles.authBar}>
          {checkingUser ? (
            <span>Checking account session…</span>
          ) : user ? (
            <>
              <span><CheckCircle2 size={15} style={{ verticalAlign: "text-bottom", color: "#1d6b3a" }} /> Signed in as <b>{user.email}</b></span>
              <Link href="/login">View Profile</Link>
            </>
          ) : (
            <>
              <span><Lock size={14} style={{ verticalAlign: "text-bottom" }} /> Login required before completing registration.</span>
              <Link href="/login?next=/registration/new">Login / Sign Up with Gmail</Link>
            </>
          )}
        </div>

        <h2>Registration &amp; Appointment Request</h2>

        <label htmlFor="name">Full Name</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />

        <div className={styles.grid2}>
          <div>
            <label htmlFor="phone">Phone (10 digits)</label>
            <input
              id="phone"
              type="tel"
              inputMode="numeric"
              pattern="[0-9]{10}"
              title="10-digit mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              autoComplete="tel"
            />
          </div>
          <div>
            <label htmlFor="email">Gmail / Contact Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>
        </div>

        <label htmlFor="address">Address / Institution</label>
        <textarea
          id="address"
          rows="2"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          required
          autoComplete="street-address"
        />

        <label htmlFor="service">Select Laboratory Service</label>
        <select id="service" value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
          <option value="" disabled>Select a service</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} {s.fee_paise ? `– ₹${(s.fee_paise / 100).toLocaleString("en-IN")}` : "– Free"}
            </option>
          ))}
        </select>

        <div className={styles.grid2}>
          <div>
            <label htmlFor="slot1">Preferred Appointment Slot 1</label>
            <select id="slot1" value={preferredSlot1} onChange={(e) => setPreferredSlot1(e.target.value)} required>
              <option value="2026-12-15 10:00 AM - 11:00 AM">Tue, 15 Dec · 10:00 AM – 11:00 AM</option>
              <option value="2026-12-16 02:00 PM - 03:30 PM">Wed, 16 Dec · 02:00 PM – 03:30 PM</option>
              <option value="2026-12-17 11:00 AM - 12:30 PM">Thu, 17 Dec · 11:00 AM – 12:30 PM</option>
              <option value="2026-12-18 03:00 PM - 04:30 PM">Fri, 18 Dec · 03:00 PM – 04:30 PM</option>
            </select>
          </div>
          <div>
            <label htmlFor="slot2">Preferred Appointment Slot 2 (Optional)</label>
            <select id="slot2" value={preferredSlot2} onChange={(e) => setPreferredSlot2(e.target.value)}>
              <option value="">No second preference</option>
              <option value="2026-12-19 10:00 AM - 11:30 AM">Sat, 19 Dec · 10:00 AM – 11:30 AM</option>
              <option value="2026-12-21 02:00 PM - 03:30 PM">Mon, 21 Dec · 02:00 PM – 03:30 PM</option>
              <option value="2026-12-22 10:30 AM - 12:00 PM">Tue, 22 Dec · 10:30 AM – 12:00 PM</option>
            </select>
          </div>
        </div>

        {selectedService && (
          <div className={styles.review}>
            <h3>Registration Review</h3>
            <p><b>Service:</b> {selectedService.name} ({selectedService.duration || "45 mins"})</p>
            <p><b>Description:</b> {selectedService.description}</p>
            <p>
              <b>Total Payable (Server-Verified):</b>{" "}
              {selectedService.fee_paise ? `₹${(selectedService.fee_paise / 100).toLocaleString("en-IN")}` : "Free"}
            </p>
          </div>
        )}

        <label className={styles.termsRow}>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
          />
          <span>
            I confirm that the entered details are accurate and accept the MotionX Lab testing guidelines, safety terms (v1.0), and appointment review policy.
          </span>
        </label>

        {err && <p className={styles.msg} role="alert">{err}</p>}

        <button className={styles.btn} disabled={busy}>
          {busy
            ? "Submitting…"
            : !user
            ? "Continue to Login & Register"
            : selectedService?.fee_paise === 0
            ? "Confirm Free Registration"
            : "Proceed to Razorpay Payment"}
        </button>
      </form>
    </div>
  );
}

export default function RegistrationForm() {
  return (
    <Suspense fallback={<div className={styles.wrap}><div className={styles.panel}><p>Loading registration…</p></div></div>}>
      <Inner />
    </Suspense>
  );
}
