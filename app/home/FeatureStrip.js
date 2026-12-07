"use client";
import { Bone, ScanLine, HeartPulse, Trophy } from "lucide-react";
import styles from "./home.module.css";

const items = [
  { label: "Biomechanics", sub: "Joint kinetics & force analysis", Icon: Bone },
  { label: "Motion Analysis", sub: "3D optical marker tracking", Icon: ScanLine },
  { label: "Human Performance", sub: "Gait, posture & ergonomics", Icon: HeartPulse },
  { label: "Sports Science", sub: "Sprint & athletic optimization", Icon: Trophy },
];

function onCardMove(e) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = e.clientX - r.left;
  const y = e.clientY - r.top;
  const rx = ((y / r.height) - 0.5) * -8;
  const ry = ((x / r.width) - 0.5) * 8;
  el.style.setProperty("--mx", `${x}px`);
  el.style.setProperty("--my", `${y}px`);
  el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
  el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
}

function onCardLeave(e) {
  const el = e.currentTarget;
  el.style.setProperty("--rx", "0deg");
  el.style.setProperty("--ry", "0deg");
}

export default function FeatureStrip() {
  return (
    <section id="features" className={styles.strip} aria-label="Research areas">
      {items.map(({ label, sub, Icon }, i) => (
        <div
          key={label}
          className={styles.feature}
          style={{ "--i": i }}
          onMouseMove={onCardMove}
          onMouseLeave={onCardLeave}
        >
          <span className={styles.icon}><Icon size={30} strokeWidth={1.7} /></span>
          <span className={styles.featTitle}>{label}</span>
          <span className={styles.featSub}>{sub}</span>
        </div>
      ))}
    </section>
  );
}
