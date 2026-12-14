"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import HoloRunner from "./HoloRunner";
import styles from "./home.module.css";

export default function Hero() {
  return (
    <section className={styles.hero}>
      {/* Put your lab photo at public/images/hero-lab.jpg */}
      <div className={styles.photo} aria-hidden="true" />
      <div className={styles.veil} aria-hidden="true" />
      <div className={styles.stage}>
        <HoloRunner className={styles.holo} />
      </div>
      <div className={styles.copy}>
        <h1 className={styles.title}><span className={styles.vit}>VIT</span> <span className={styles.motion}>Motion</span><span className={styles.crimson}>X</span></h1>
        <p className={styles.tag}>Center for Human Movement Analytics (CeHMA)<br />VIT Chennai</p>
        <p className={styles.desc}>A premier research laboratory in biomechanics, motion analysis and human performance.</p>
        <Link href="/equipment" className={styles.btn}>Explore More <ArrowRight size={18} /></Link>
      </div>
    </section>
  );
}
