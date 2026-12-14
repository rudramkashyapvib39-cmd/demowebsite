"use client";
import { useCallback, useEffect, useState } from "react";
import { LogOut } from "lucide-react";
import PhoneLogin from "./PhoneLogin";
import NewRegistration from "./NewRegistration";
import MyRegistrations from "./MyRegistrations";
import styles from "./portal.module.css";

// One page: phone-OTP login, then "New registration" and "Your registrations" side by side
// (stacked on phones).
export default function Portal() {
  const [state, setState] = useState({ loading: true, user: null, registrations: [] });

  const load = useCallback(async () => {
    try {
      const d = await fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json());
      setState({ loading: false, user: d.user, registrations: d.registrations || [] });
    } catch {
      setState({ loading: false, user: null, registrations: [] });
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    load();
  }

  if (state.loading) return <div className={styles.page}><p className={styles.muted}>Loading…</p></div>;
  if (!state.user) return <div className={styles.page}><PhoneLogin onDone={load} /></div>;

  return (
    <div className={styles.page}>
      <div className={styles.bar}>
        <div>
          <b>+91 {state.user.phone}</b>
          <span className={styles.muted}> · logged in</span>
        </div>
        <button className={styles.ghost} onClick={logout}><LogOut size={15} /> Log out</button>
      </div>
      <div className={styles.cols}>
        <NewRegistration user={state.user} onVerified={load} />
        <MyRegistrations registrations={state.registrations} />
      </div>
    </div>
  );
}
