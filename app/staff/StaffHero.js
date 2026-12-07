import { ArrowDown } from "lucide-react";
import styles from "./staff.module.css";

export default function StaffHero() {
  return (
    <section className={styles.hero}>
      <div className={styles.copy}>
        <h1>Our People</h1>
        <p className={styles.tag}>Experts. Mentors. Innovators.</p>
        <p className={styles.desc}>Meet the dedicated faculty, researchers and students who drive the Motion Lab.</p>
        <a href="#team" className={styles.btn}>Meet Our Team <ArrowDown size={18} /></a>
      </div>
      {/* Dummy photo is at public/images/staff-hero.jpg — replace it with your real team photo */}
      <div className={styles.photo}>
        <img src="/images/staff-hero.jpg" alt="Lab team working at a motion analysis workstation" />
      </div>
    </section>
  );
}
