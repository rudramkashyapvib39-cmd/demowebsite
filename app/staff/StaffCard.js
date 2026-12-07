import { Mail, Link2 } from "lucide-react";
import styles from "./staff.module.css";

const initials = (n) => n.replace(/^Dr\.\s*/, "").split(" ").map((w) => w[0]).slice(0, 2).join("");

function LinkedInIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.1c.5-1 1.8-1.9 3.7-1.9 4 0 4.7 2.6 4.7 6V21h-4v-5c0-1.2 0-2.7-1.7-2.7s-1.9 1.3-1.9 2.6V21h-4z" />
    </svg>
  );
}

export default function StaffCard({ person }) {
  const { name, role, photo, bio, linkedin, email } = person;
  return (
    <article className={styles.card}>
      <div className={styles.info}>
        <div>
          <h2>{name}</h2>
          <p className={styles.role}>{role}</p>
          <p className={styles.bio}>{bio}</p>
        </div>
        <div className={styles.connectBar}>
          <span className={styles.connector} aria-hidden="true" title="Connect">
            <Link2 size={15} />
          </span>
          <div className={styles.links}>
            <a
              className={styles.lbtn}
              href={linkedin || undefined}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!linkedin}
            >
              <LinkedInIcon /> LinkedIn
            </a>
            <a
              className={`${styles.lbtn} ${styles.fill}`}
              href={email ? `mailto:${email}` : undefined}
              aria-disabled={!email}
            >
              <Mail size={14} /> Email
            </a>
          </div>
        </div>
      </div>
      <div className={styles.portrait}>
        {photo ? (
          <img src={photo} alt={name} loading="lazy" />
        ) : (
          <span className={styles.fallback} aria-hidden="true">{initials(name)}</span>
        )}
      </div>
    </article>
  );
}
