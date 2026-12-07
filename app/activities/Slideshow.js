"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { activities } from "./activitiesData";
import styles from "./activities.module.css";

export default function Slideshow() {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touchX = useRef(null);
  const n = activities.length;
  const go = (d) => setI((v) => (v + d + n) % n);

  useEffect(() => { setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (!playing || held || reduced) return;
    const t = setInterval(() => go(1), 5000);
    return () => clearInterval(t);
  }, [playing, held, reduced]);

  const a = activities[i];
  return (
    <section className={styles.wrap} aria-roledescription="carousel" aria-label="Lab activities">
      <div className={styles.stage}
        onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}
        onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touchX.current; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); }}>
        <div key={i} className={styles.slide} aria-live="polite">
          {a.photo ? <img src={a.photo} alt={a.title} /> : <div className={styles.empty}>Photo: {a.title}</div>}
          <div className={styles.cap}>{a.title}</div>
        </div>
        <button className={`${styles.arrow} ${styles.l}`} onClick={() => go(-1)} aria-label="Previous slide"><ChevronLeft /></button>
        <button className={`${styles.arrow} ${styles.r}`} onClick={() => go(1)} aria-label="Next slide"><ChevronRight /></button>
      </div>
      <div className={styles.controls}>
        <button onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause slideshow" : "Play slideshow"}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
        <div className={styles.dots}>
          {activities.map((x, k) => <button key={x.title} className={k === i ? styles.on : ""} onClick={() => setI(k)} aria-label={`Slide ${k + 1}: ${x.title}`} />)}
        </div>
      </div>
    </section>
  );
}
