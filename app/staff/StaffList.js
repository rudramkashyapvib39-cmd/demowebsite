import { staff, scholars } from "./staffData";
import StaffCard from "./StaffCard";
import ScholarCard from "./ScholarCard";
import Reveal from "../../components/Reveal/Reveal";
import styles from "./staff.module.css";

export default function StaffList() {
  return (
    <section id="team" className={styles.team} aria-label="Staff members">
      <div className={styles.list}>
        {staff.map((person, i) => (
          <Reveal key={person.name} delay={i * 70}>
            <StaffCard person={person} />
          </Reveal>
        ))}
      </div>

      {scholars.length > 0 && (
        <div className={styles.scholars}>
          <Reveal><h2 className={styles.scholarsTitle}>Research Scholars</h2></Reveal>
          <div className={styles.miniGrid}>
            {scholars.map((p, i) => (
              <Reveal key={p.name + i} delay={i * 60}><ScholarCard person={p} /></Reveal>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
