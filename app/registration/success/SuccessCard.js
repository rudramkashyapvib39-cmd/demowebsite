"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import styles from "../registration.module.css";

export default function SuccessCard() {
  const app = useSearchParams().get("app");
  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <h2>Your application number</h2>
        <div className={styles.big}>{app || "Not available"}</div>
        <p>Save this number. You need it to track your visit and entry status.</p>
        <Link href="/registration/existing" className={styles.btn}>Track my application</Link>
      </div>
    </div>
  );
}
