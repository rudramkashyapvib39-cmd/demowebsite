import styles from "./PageHero.module.css";

export default function PageHero({ title, tag, desc, children }) {
  return (
    <section className={styles.hero}>
      <div className={styles.copy}>
        <h1>{title}</h1>
        {tag && <p className={styles.tag}>{tag}</p>}
        {desc && <p className={styles.desc}>{desc}</p>}
        {children}
      </div>
      <div className={styles.orb} aria-hidden="true"><i /><i /><i /></div>
    </section>
  );
}
