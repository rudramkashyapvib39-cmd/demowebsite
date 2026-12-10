import { Mail } from "lucide-react";
import styles from "./staff.module.css";

const initials = (n) => n.replace(/^Dr\.\s*/, "").split(" ").map((w) => w[0]).slice(0, 2).join("");

function LinkedInIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.1c.5-1 1.8-1.9 3.7-1.9 4 0 4.7 2.6 4.7 6V21h-4v-5c0-1.2 0-2.7-1.7-2.7s-1.9 1.3-1.9 2.6V21h-4z" />
    </svg>
  );
}

export default function ScholarCard({ person }) {
  const { name, role, photo, linkedin, email } = person;
  return (
    <article className={styles.mini}>
      <div className={styles.miniPhoto}>
        {photo ? <img src={photo} alt={name} loading="lazy" /> : <span aria-hidden="true">{initials(name)}</span>}
      </div>
      <h3>{name}</h3>
      <p>{role}</p>
      <div className={styles.miniLinks}>
        <a href={linkedin || undefined} target="_blank" rel="noopener noreferrer" aria-label={`${name} on LinkedIn`} aria-disabled={!linkedin}><LinkedInIcon /></a>
        <a href={email ? `mailto:${email}` : undefined} aria-label={`Email ${name}`} aria-disabled={!email}><Mail size={15} /></a>
      </div>
    </article>
  );
}
