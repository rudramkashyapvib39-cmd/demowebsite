"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, KeyRound, ShieldCheck, LogOut, FileDown, ArrowRight, UserCheck } from "lucide-react";
import styles from "./login.module.css";

function Inner() {
  const router = useRouter();
  const params = useSearchParams();
  const nextUrl = params.get("next") || "";

  const [mode, setMode] = useState("login"); // login | signup | reset
  const [step, setStep] = useState(1); // 1=email, 2=otp, 3=password
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [user, setUser] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loadingMe, setLoadingMe] = useState(true);

  async function refreshMe() {
    setLoadingMe(true);
    try {
      const r = await fetch("/api/auth/me");
      const d = await r.json();
      setUser(d.user || null);
      setRegistrations(d.registrations || []);
    } catch {
      setUser(null);
    } finally {
      setLoadingMe(false);
    }
  }

  useEffect(() => {
    refreshMe();
  }, []);

  function switchMode(m) {
    setMode(m);
    setStep(1);
    setOtp("");
    setDemoOtp("");
    setPassword("");
    setConfirmPassword("");
    setErr("");
    setMsg("");
  }

  async function handleLogin(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Sign in failed.");
      await refreshMe();
      if (nextUrl) router.push(nextUrl);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setDemoOtp("");
    setBusy(true);
    try {
      const purpose = mode === "reset" ? "reset" : "signup";
      const r = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not send OTP.");
      setMsg(d.message || "OTP sent to your Gmail.");
      if (d.demoOtp) setDemoOtp(d.demoOtp);
      setStep(2);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const purpose = mode === "reset" ? "reset" : "signup";
      const r = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose, otp }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "OTP verification failed.");
      setMsg(d.message || "OTP verified.");
      setStep(3);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSetPassword(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (password.length < 8) return setErr("Password must be at least 8 characters.");
    if (password !== confirmPassword) return setErr("Password and Confirm Password do not match.");
    setBusy(true);
    try {
      const purpose = mode === "reset" ? "reset" : "signup";
      const r = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, purpose, password, confirmPassword }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not save password.");
      setMsg(purpose === "reset" ? "Password reset complete. You are now signed in." : "Account created and signed in!");
      await refreshMe();
      if (nextUrl) router.push(nextUrl);
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setRegistrations([]);
    switchMode("login");
  }

  if (loadingMe) {
    return (
      <div className={styles.wrap}>
        <div className={styles.panel}><p>Checking session…</p></div>
      </div>
    );
  }

  if (user) {
    return (
      <div className={styles.wrap}>
        <div className={styles.panel}>
          <div className={styles.profileHead}>
            <div>
              <span className={styles.badge}><UserCheck size={14} /> Verified Gmail Account</span>
              <h2>{user.name || user.email}</h2>
              <p className={styles.sub}>{user.email} · Role: <b>{user.role}</b></p>
            </div>
            <div className={styles.headActions}>
              {nextUrl ? (
                <Link href={nextUrl} className={styles.btn}>
                  Continue Registration <ArrowRight size={16} />
                </Link>
              ) : (
                <Link href="/registration/new" className={styles.btn}>
                  New Registration <ArrowRight size={16} />
                </Link>
              )}
              {(user.role === "admin" || user.role === "super_admin") && (
                <Link href="/admin" className={styles.ghostBtn}>Admin Portal</Link>
              )}
              <button type="button" onClick={handleLogout} className={styles.ghostBtn}>
                <LogOut size={15} /> Sign Out
              </button>
            </div>
          </div>

          <div className={styles.history}>
            <h3>Your Lab Registrations</h3>
            {!registrations.length ? (
              <p className={styles.empty}>No registrations yet. Click <b>New Registration</b> to book a service.</p>
            ) : (
              <div className={styles.regList}>
                {registrations.map((reg) => (
                  <div key={reg.application_no} className={styles.regRow}>
                    <div>
                      <strong>{reg.application_no}</strong> — {reg.service_name}
                      <p className={styles.regMeta}>
                        Status: <b>{reg.status}</b> · Appointment: <b>{reg.appointment_status}</b>
                        {reg.visit_date ? ` · Visit Date: ${reg.visit_date}` : ""}
                      </p>
                    </div>
                    <div className={styles.regBtns}>
                      {reg.status === "awaiting_payment" && (
                        <Link href={`/registration/payment?id=${reg.id}`} className={styles.smallBtn}>
                          Pay Now
                        </Link>
                      )}
                      {(reg.status === "confirmed" || reg.status === "registered" || reg.status === "completed") && (
                        <a href={`/api/documents/${encodeURIComponent(reg.application_no)}`} className={styles.smallBtn}>
                          <FileDown size={14} /> Certificate PDF
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.panel}>
        {nextUrl && (
          <div className={styles.notice}>
            Please sign in with your Gmail account (or create a new profile via OTP) to complete your registration. Your form details are saved.
          </div>
        )}

        <div className={styles.tabs} role="tablist">
          <button type="button" className={mode === "login" ? styles.activeTab : ""} onClick={() => switchMode("login")}>
            Sign In
          </button>
          <button type="button" className={mode === "signup" ? styles.activeTab : ""} onClick={() => switchMode("signup")}>
            New User (Gmail OTP)
          </button>
          <button type="button" className={mode === "reset" ? styles.activeTab : ""} onClick={() => switchMode("reset")}>
            Forgot Password
          </button>
        </div>

        {mode === "login" && (
          <form onSubmit={handleLogin}>
            <h2>Sign in to MotionX Portal</h2>
            <p className={styles.sub}>Use your verified Gmail address and password.</p>
            <label htmlFor="loginEmail"><Mail size={14} /> Gmail Address</label>
            <input
              id="loginEmail"
              type="email"
              placeholder="yourname@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <label htmlFor="loginPwd"><KeyRound size={14} /> Password</label>
            <input
              id="loginPwd"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
            <div className={styles.forgotRow}>
              <button type="button" className={styles.linkBtn} onClick={() => switchMode("reset")}>
                Forgot password? Reset via Gmail OTP
              </button>
            </div>
            {err && <p className={styles.err} role="alert">{err}</p>}
            {msg && <p className={styles.ok}>{msg}</p>}
            <button className={styles.btn} disabled={busy}>{busy ? "Signing in…" : "Sign In"}</button>
          </form>
        )}

        {(mode === "signup" || mode === "reset") && (
          <div>
            <h2>{mode === "signup" ? "Create Account with Gmail OTP" : "Reset Password via Gmail OTP"}</h2>
            <p className={styles.sub}>
              Step {step} of 3: {step === 1 ? "Verify Gmail" : step === 2 ? "Enter 6-digit OTP" : "Set New Password"}
            </p>

            {step === 1 && (
              <form onSubmit={handleSendOtp}>
                {mode === "signup" && (
                  <>
                    <label htmlFor="signupName">Full Name</label>
                    <input
                      id="signupName"
                      type="text"
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </>
                )}
                <label htmlFor="otpEmail"><Mail size={14} /> Gmail Address</label>
                <input
                  id="otpEmail"
                  type="email"
                  placeholder="yourname@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                {err && <p className={styles.err} role="alert">{err}</p>}
                <button className={styles.btn} disabled={busy}>
                  {busy ? "Sending OTP…" : "Send OTP to Gmail"}
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleVerifyOtp}>
                <p className={styles.sub}>Enter the 6-digit OTP sent to <b>{email}</b>.</p>
                {demoOtp && (
                  <div className={styles.demoBox}>
                    <ShieldCheck size={16} /> <span>Demo Mode OTP (no email API key set): <b>{demoOtp}</b></span>
                  </div>
                )}
                <label htmlFor="otpCode">6-Digit OTP</label>
                <input
                  id="otpCode"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
                {err && <p className={styles.err} role="alert">{err}</p>}
                {msg && <p className={styles.ok}>{msg}</p>}
                <div className={styles.btnRow}>
                  <button className={styles.btn} disabled={busy}>{busy ? "Verifying…" : "Verify OTP"}</button>
                  <button type="button" className={styles.ghostBtn} onClick={() => setStep(1)}>Change Gmail</button>
                </div>
              </form>
            )}

            {step === 3 && (
              <form onSubmit={handleSetPassword}>
                <label htmlFor="newPwd">New Password (minimum 8 characters)</label>
                <input
                  id="newPwd"
                  type="password"
                  minLength={8}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <label htmlFor="confirmPwd">Confirm Password</label>
                <input
                  id="confirmPwd"
                  type="password"
                  minLength={8}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
                {err && <p className={styles.err} role="alert">{err}</p>}
                {msg && <p className={styles.ok}>{msg}</p>}
                <button className={styles.btn} disabled={busy}>
                  {busy ? "Saving…" : mode === "reset" ? "Reset Password & Sign In" : "Save Password & Sign In"}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AuthPortal() {
  return (
    <Suspense fallback={<div className={styles.wrap}><div className={styles.panel}><p>Loading portal…</p></div></div>}>
      <Inner />
    </Suspense>
  );
}
