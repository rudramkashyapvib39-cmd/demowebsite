"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import styles from "../registration.module.css";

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
  { id: "upi", label: "UPI (GPay / PhonePe / Paytm)" },
  { id: "debit", label: "Debit Card" },
  { id: "credit", label: "Credit Card" },
  { id: "netbanking", label: "Net Banking" },
];

function Inner() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const [method, setMethod] = useState("upi");
  const [orderInfo, setOrderInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!id) return;
    fetch("/api/payment/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId: id }),
    })
      .then(async (r) => {
        const d = await r.json();
        if (r.status === 401) {
          router.push(`/login?next=${encodeURIComponent(`/registration/payment?id=${id}`)}`);
          return;
        }
        if (!r.ok) throw new Error(d.error || "Could not prepare payment order.");
        setOrderInfo(d);
      })
      .catch((x) => setErr(x.message));
  }, [id, router]);

  async function pay() {
    if (!orderInfo) return;
    setErr("");
    setBusy(true);
    try {
      if (orderInfo.demoMode) {
        const v = await fetch("/api/payment/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpay_order_id: orderInfo.orderId,
            demoMethod: method,
          }),
        });
        const d = await v.json();
        if (!v.ok) throw new Error(d.error || "Demo payment verification failed.");
        router.push(`/registration/success?no=${encodeURIComponent(d.applicationNo)}`);
        return;
      }

      if (!(await loadRazorpay())) throw new Error("Could not load Razorpay Checkout.");
      const rzp = new window.Razorpay({
        key: orderInfo.keyId,
        order_id: orderInfo.orderId,
        amount: orderInfo.amount,
        currency: "INR",
        name: "Motion Lab, VIT Chennai",
        description: orderInfo.service,
        prefill: { name: orderInfo.name, email: orderInfo.email, contact: orderInfo.phone },
        method: {
          upi: method === "upi",
          card: method === "debit" || method === "credit",
          netbanking: method === "netbanking",
          wallet: false,
          emi: false,
          paylater: false,
        },
        theme: { color: "#3b2f9a" },
        handler: async (resp) => {
          const v = await fetch("/api/payment/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resp),
          });
          const d = await v.json();
          if (v.ok) router.push(`/registration/success?no=${encodeURIComponent(d.applicationNo)}`);
          else {
            setErr(d.error || "Verification failed. Contact the lab if money was deducted.");
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.open();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }

  if (!id) {
    return (
      <div className={styles.wrap}>
        <p className={styles.msg}>No registration found. Please start from New Registration.</p>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.panel}>
        <h2>Razorpay Checkout</h2>

        {orderInfo && (
          <div className={styles.review}>
            <h3>Order Summary</h3>
            <p><b>Registration ID:</b> {orderInfo.applicationNo}</p>
            <p><b>Service:</b> {orderInfo.service}</p>
            <p><b>Order ID:</b> {orderInfo.orderId}</p>
            <p><b>Payable Amount:</b> ₹{(orderInfo.amount / 100).toLocaleString("en-IN")}</p>
          </div>
        )}

        <div className={styles.pay} role="radiogroup" aria-label="Payment method">
          {methods.map((m) => (
            <label key={m.id}>
              <input type="radio" name="m" checked={method === m.id} onChange={() => setMethod(m.id)} />
              {m.label}
            </label>
          ))}
        </div>

        {orderInfo?.demoMode && (
          <div className={styles.demoNotice}>
            <ShieldCheck size={15} style={{ verticalAlign: "text-bottom" }} />{" "}
            <b>Razorpay Demo / Integration Preview:</b> Live/Test Razorpay keys are not set in `.env.local` yet. Clicking below simulates a server-verified Razorpay checkout (`{method.toUpperCase()}`) and issues your PDF Registration Certificate. Add `RAZORPAY_KEY_ID` &amp; `RAZORPAY_KEY_SECRET` in `.env.local` to enable live Razorpay Checkout.
          </div>
        )}

        {err && <p className={styles.msg} role="alert">{err}</p>}
        <button className={styles.btn} onClick={pay} disabled={busy || !orderInfo}>
          {busy ? "Verifying payment…" : orderInfo?.demoMode ? "Complete Razorpay Demo Payment" : "Pay Securely with Razorpay"}
        </button>
      </div>
    </div>
  );
}

export default function PaymentOptions() {
  return (
    <Suspense fallback={<div className={styles.wrap}><div className={styles.panel}><p>Loading checkout…</p></div></div>}>
      <Inner />
    </Suspense>
  );
}
