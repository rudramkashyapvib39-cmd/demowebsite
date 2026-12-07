"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import styles from "./Slideshow.module.css";

// slides: [{ src, caption }]. Arrows, dots, autoplay with pause/play,
// pause on hover/focus, swipe, keyboard arrows. No autoplay if reduced motion is on.
export default function Slideshow({ slides, interval = 5000 }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);
  const x0 = useRef(null);
  const n = slides.length;
  const go = (d) => setI((v) => (v + d + n) % n);

  useEffect(() => { setReduced(matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  useEffect(() => {
    if (!playing || held || reduced || n < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), interval);
    return () => clearInterval(t);
  }, [playing, held, reduced, n, interval]);

  const onKey = (e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); };
  const onUp = (e) => { if (x0.current == null) return; const dx = e.clientX - x0.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); x0.current = null; };

  return (
    <div className={styles.wrap} tabIndex={0} onKeyDown={onKey} role="group" aria-roledescription="carousel" aria-label="Photo slideshow"
      onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}>
      <div className={styles.stage} onPointerDown={(e) => (x0.current = e.clientX)} onPointerUp={onUp}>
        <div className={styles.rail} style={{ transform: `translateX(-${i * 100}%)` }}>
          {slides.map((s, k) => (
            <figure key={k} className={styles.slide} aria-hidden={k !== i}>
              {s.src ? <img src={s.src} alt={s.caption} loading={k ? "lazy" : "eager"} draggable="false" /> : <div className={styles.ph}>{s.caption}<small>Add photo</small></div>}
              <figcaption>{s.caption}</figcaption>
            </figure>
          ))}
        </div>
        <button className={`${styles.arrow} ${styles.l}`} onClick={() => go(-1)} aria-label="Previous slide"><ChevronLeft /></button>
        <button className={`${styles.arrow} ${styles.r}`} onClick={() => go(1)} aria-label="Next slide"><ChevronRight /></button>
      </div>
      <div className={styles.bar}>
        <button className={styles.pp} onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause slideshow" : "Play slideshow"}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
        <div className={styles.dots}>{slides.map((_, k) => <button key={k} className={k === i ? styles.on : ""} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} />)}</div>
        <span className={styles.count} aria-live="polite">{i + 1} / {n}</span>
      </div>
    </div>
  );
}
