import { Bell } from "lucide-react";
import styles from "./notification.module.css";

export default function NotificationList({ items }) {
  return (
    <ul className={styles.list}>
      {items.map((n) => (
        <li key={n.id} className={styles.item}>
          <span className={styles.ic}><Bell size={20} /></span>
          <div><h3>{n.title}</h3><p>{n.body}</p>
            <time dateTime={new Date(n.created_at).toISOString()}>{new Date(n.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time></div>
        </li>
      ))}
    </ul>
  );
}
