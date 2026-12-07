"use client";
import { useEffect, useRef } from "react";
import styles from "./Reveal.module.css";

// Fades + lifts content in as it scrolls into view. Content stays visible if motion is reduced.
export default function Reveal({ children, delay = 0, as: Tag = "div", className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) { el?.classList.add(styles.in); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add(styles.in); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`${styles.r} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}
