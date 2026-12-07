import { staff } from "./staffData";
import StaffCard from "./StaffCard";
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
    </section>
  );
}
