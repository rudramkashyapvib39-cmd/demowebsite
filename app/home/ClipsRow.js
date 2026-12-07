"use client";
import { useRef, useState } from "react";
import { Play } from "lucide-react";
import Reveal from "../../components/Reveal/Reveal";
import styles from "./home.module.css";

// Replace each src with your 10-second clips in public/videos/
const clips = [
  { title: "Gait analysis", mode: "gait", src: "" },
  { title: "Squat assessment", mode: "squat", src: "" },
  { title: "Sprint capture", mode: "sprint", src: "" },
];

function ClipCard({ clip, delay }) {
  const videoRef = useRef(null);
  const cardRef = useRef(null);
  const [playing, setPlaying] = useState(false);

  const startPlay = () => {
    setPlaying(true);
    const v = videoRef.current;
    if (v) {
      v.play().catch(() => {});
    }
  };

  const stopPlay = () => {
    setPlaying(false);
    const v = videoRef.current;
    if (v) {
      v.pause();
    }
  };

  const onMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty("--mx", `${x}px`);
    el.style.setProperty("--my", `${y}px`);
    el.style.setProperty("--rx", `${(((y / r.height) - 0.5) * -5).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(((x / r.width) - 0.5) * 5).toFixed(2)}deg`);
  };

  const onLeave = () => {
    stopPlay();
    const el = cardRef.current;
    if (el) {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    }
  };

  return (
    <Reveal as="figure" delay={delay}>
      <div
        ref={cardRef}
        className={`${styles.clipCard} ${playing ? styles.clipPlaying : ""}`}
        tabIndex={0}
        onMouseEnter={startPlay}
        onMouseLeave={onLeave}
        onMouseMove={onMove}
        onFocus={startPlay}
        onBlur={stopPlay}
      >
        {clip.src ? (
          <video
            ref={videoRef}
            src={clip.src}
            muted
            loop
            playsInline
            preload="metadata"
            controls={playing}
          />
        ) : (
          <div className={styles.empty}>
            <div className={`${styles.simStage} ${styles[`sim_${clip.mode}`]}`} aria-hidden="true">
              <span className={styles.simLine} />
              <span className={styles.simRunner} />
            </div>
            <span className={styles.clipHint}>
              <Play size={14} /> {playing ? "Playing preview" : "Hover to play clip"}
            </span>
          </div>
        )}
      </div>
      <figcaption>{clip.title}</figcaption>
    </Reveal>
  );
}

export default function ClipsRow() {
  return (
    <section className={styles.clips}>
      <Reveal><h2>The lab at work</h2></Reveal>
      <div className={styles.clipGrid}>
        {clips.map((c, i) => (
          <ClipCard key={c.title} clip={c} delay={i * 120} />
        ))}
      </div>
    </section>
  );
}
