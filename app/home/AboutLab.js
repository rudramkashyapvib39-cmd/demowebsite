import Reveal from "../../components/Reveal/Reveal";
import styles from "./home.module.css";

// Edit this text: a short description of the lab (3 to 5 lines works best).
const description =
  "Motion Lab at VIT Chennai is a research laboratory for biomechanics, motion analysis and human performance. " +
  "Add your own short description here: what the lab studies, the equipment it uses and who it works with.";

export default function AboutLab() {
  return (
    <section className={styles.about} aria-labelledby="about-lab">
      <Reveal className={styles.aboutIn}>
        <h2 id="about-lab">About the Lab</h2>
        <div className={styles.bar} />
        <p>{description}</p>
      </Reveal>
    </section>
  );
}
