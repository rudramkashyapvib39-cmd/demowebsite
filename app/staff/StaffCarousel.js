"use client";
import { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { staff } from "./staffData";
import StaffCard from "./StaffCard";
import styles from "./staff.module.css";

export default function StaffCarousel() {
  const track = useRef(null);
  const [active, setActive] = useState(0);

  const step = () => (track.current.firstChild?.getBoundingClientRect().width || 280) + 20;
  const move = (dir) => track.current.scrollBy({ left: dir * step(), behavior: "smooth" });
  const onScroll = () => setActive(Math.round(track.current.scrollLeft / step()));
  useEffect(() => { onScroll(); }, []);

  return (
    <section id="team" className={styles.team} aria-roledescription="carousel" aria-label="Staff members">
      <div className={styles.rail}>
        <button className={styles.arrow} onClick={() => move(-1)} aria-label="Previous"><ChevronLeft /></button>
        <div className={styles.track} ref={track} onScroll={onScroll} tabIndex={0}>
          {staff.map((p) => <StaffCard key={p.name} person={p} />)}
        </div>
        <button className={styles.arrow} onClick={() => move(1)} aria-label="Next"><ChevronRight /></button>
      </div>
      <div className={styles.dots}>
        {staff.map((p, i) => (
          <button key={p.name} aria-label={`Show ${p.name}`} className={i === active ? styles.on : ""}
            onClick={() => track.current.scrollTo({ left: i * step(), behavior: "smooth" })} />
        ))}
      </div>
    </section>
  );
}
