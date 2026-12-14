"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { QrCode, ShieldCheck } from "lucide-react";
import styles from "./payment.module.css";

const loadRazorpay = () =>
  new Promise((ok) => {
    if (window.Razorpay) return ok(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => ok(true);
    s.onerror = () => ok(false);
    document.body.appendChild(s);
  });

const methods = [
  { id: "upi", label: "UPI" },
  { id: "debit", label: "Debit card" },
  { id: "credit", label: "Credit card" },
  { id: "netbanking", label: "Net banking" },
];
const VPA = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

function Inner() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const [method, setMethod] = useState("upi");
  const [upiMode, setUpiMode] = useState("qr"); // qr | id
  const [vpa, setVpa] = useState("");
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!id) return;
    fetch("/api/payment/create-order", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ registrationId: id }) })
      .then(async (r) => {
        const d = await r.json();
        if (r.status === 401) return router.push("/registration");
        if (!r.ok) throw new Error(d.error || "Could not prepare the payment.");
        setOrder(d);
      })
      .catch((x) => setErr(x.message));
  }, [id, router]);

  const done = (no) => router.push(`/registration/success?no=${encodeURIComponent(no)}`);
  const payLabel = method === "upi" ? (upiMode === "id" ? "UPI ID" : "UPI QR") : method;

  async function pay() {
    if (!order) return;
    if (method === "upi" && upiMode === "id" && !VPA.test(vpa.trim())) return setErr("Enter a valid UPI ID, for example name@bank.");
    setErr(""); setBusy(true);
    try {
      if (order.demoMode) {
        const v = await fetch("/api/payment/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ razorpay_order_id: order.orderId, demoMethod: payLabel }) });
        const d = await v.json();
        if (!v.ok) throw new Error(d.error || "Demo payment failed.");
        return done(d.applicationNo);
      }
      if (!(await loadRazorpay())) throw new Error("Could not load Razorpay Checkout.");
      const prefill = { name: order.name, email: order.email, contact: order.phone };
      if (method === "upi" && upiMode === "id") { prefill.method = "upi"; prefill.vpa = vpa.trim(); }
      else if (method === "upi") prefill.method = "upi";
      else if (method === "netbanking") prefill.method = "netbanking";
      else prefill.method = "card";
      const rzp = new window.Razorpay({
        key: order.keyId, order_id: order.orderId, amount: order.amount, currency: "INR",
        name: "VIT MotionX", description: order.service, prefill,
        method: { upi: method === "upi", card: method === "debit" || method === "credit", netbanking: method === "netbanking", wallet: false, emi: false, paylater: false },
        theme: { color: "#002147" },
        handler: async (resp) => {
          const v = await fetch("/api/payment/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(resp) });
          const d = await v.json();
          if (v.ok) done(d.applicationNo);
          else { setErr(d.error || "Verification failed. Contact the lab if money was deducted."); setBusy(false); }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (x) { setErr(x.message); setBusy(false); }
  }

  if (!id) return <div className={styles.page}><p className={styles.err}>No registration found. Please start from the Registration page.</p></div>;

  return (
    <div className={styles.page}>
      <aside className={styles.qr} aria-label="UPI QR code">
        <h3><QrCode size={18} /> Scan &amp; pay</h3>
        <div className={styles.qrBox}>
          {/* Replace public/images/upi-qr.png with the lab's official UPI QR. */}
          <img src="/images/upi-qr.png" alt="UPI QR code" width="220" height="220" />
        </div>
        <p className={styles.amt}>{order ? `₹${(order.amount / 100).toLocaleString("en-IN")}` : "…"}</p>
        <p className={styles.sub}>Open any UPI app and scan, or choose a method on the right.</p>
      </aside>

      <section className={styles.panel}>
        <h2>Choose payment method</h2>
        {order && (
          <div className={styles.sum}>
            <p><b>Registration:</b> {order.applicationNo}</p>
            <p><b>Service:</b> {order.service}</p>
            <p><b>Amount:</b> ₹{(order.amount / 100).toLocaleString("en-IN")}</p>
          </div>
        )}

        <div className={styles.methods} role="radiogroup" aria-label="Payment method">
          {methods.map((m) => (
            <label key={m.id} className={method === m.id ? styles.on : ""}>
              <input type="radio" name="m" checked={method === m.id} onChange={() => setMethod(m.id)} /> {m.label}
            </label>
          ))}
        </div>

        {method === "upi" && (
          <div className={styles.upi}>
            <div className={styles.tabs} role="tablist">
              <button type="button" role="tab" aria-selected={upiMode === "qr"} className={upiMode === "qr" ? styles.tabOn : ""} onClick={() => setUpiMode("qr")}>QR code</button>
              <button type="button" role="tab" aria-selected={upiMode === "id"} className={upiMode === "id" ? styles.tabOn : ""} onClick={() => setUpiMode("id")}>UPI ID</button>
            </div>
            {upiMode === "qr" ? (
              <p className={styles.sub}>Pay with the QR code shown on this page, or continue to open Razorpay&apos;s UPI screen, which shows a QR on desktop and your UPI apps on mobile.</p>
            ) : (
              <>
                <label htmlFor="vpa">Your UPI ID</label>
                <input id="vpa" placeholder="name@bank" value={vpa} onChange={(e) => setVpa(e.target.value)} autoCapitalize="off" autoCorrect="off" />
              </>
            )}
          </div>
        )}

        {order?.demoMode && (
          <p className={styles.demo}><ShieldCheck size={15} style={{ verticalAlign: "text-bottom" }} /> <b>Demo mode:</b> Razorpay keys are not set, so the button below simulates a verified payment ({payLabel}). Add <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> to <code>.env.local</code> for real checkout.</p>
        )}
        {err && <p className={styles.err} role="alert">{err}</p>}
        <button className={styles.btn} onClick={pay} disabled={busy || !order}>
          {busy ? "Processing…" : order?.demoMode ? "Complete demo payment" : "Pay securely with Razorpay"}
        </button>
      </section>
    </div>
  );
}

export default function PaymentOptions() {
  return (
    <Suspense fallback={<div className={styles.page}><p>Loading checkout…</p></div>}>
      <Inner />
    </Suspense>
  );
}
