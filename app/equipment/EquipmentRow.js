import styles from "./equipment.module.css";

export default function EquipmentRow({ item, index }) {
  return (
    <article className={styles.row}>
      <div className={styles.name}><span className={styles.num}>{String(index + 1).padStart(2, "0")}</span><h2>{item.name}</h2></div>
      <div className={styles.photo} tabIndex={0}>
        {item.photo ? <img src={item.photo} alt={item.name} loading="lazy" /> : <div className={styles.ph}>Add photo of {item.name}</div>}
        <span className={styles.tip}>{item.name}</span>
      </div>
    </article>
  );
}
