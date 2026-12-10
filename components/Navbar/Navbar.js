"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ArrowUpRight } from "lucide-react";
import { navLinks } from "../../lib/navLinks";
import styles from "./Navbar.module.css";

// All tabs are always visible: full row on desktop, a swipeable tab strip on phones.
// Dropdown tabs open a menu on hover (desktop) or tap (phone).
export default function Navbar() {
  const path = usePathname();
  const [openDd, setOpenDd] = useState(null);
  useEffect(() => { setOpenDd(null); }, [path]);
  const sub = navLinks.find((l) => l.children && l.label === openDd);

  return (
    <header className={styles.bar}>
      {/* Reserved space for the Motion Lab logo: place it at public/images/logo.png and render
          <img src="/images/logo.png" alt="Motion Lab VIT Chennai" className={styles.logoImg} /> */}
      <Link href="/" className={styles.brand} aria-label="Motion Lab VIT Chennai home">
        <span className={styles.logoSpace} aria-hidden="true" />
      </Link>
      <nav className={styles.nav} aria-label="Main">
        {navLinks.map((l) =>
          l.children ? (
            <div key={l.label} className={styles.dd}>
              <button
                type="button"
                className={`${styles.ddBtn} ${l.children.some((c) => path === c.href) ? styles.active : ""}`}
                aria-haspopup="true"
                aria-expanded={openDd === l.label}
                onClick={() => setOpenDd(openDd === l.label ? null : l.label)}
              >
                {l.label} <ChevronDown size={15} className={styles.chev} />
              </button>
              <div className={styles.menu}>
                {l.children.map((c) => (
                  <Link key={c.href} href={c.href} className={path === c.href ? styles.active : ""}>
                    <span>{c.label}</span>
                    <ArrowUpRight size={14} className={styles.ddArrow} />
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <Link key={l.href} href={l.href} className={path === l.href ? styles.active : ""}>{l.label}</Link>
          )
        )}
        <Link href="/contact" className={styles.cta}>Contact</Link>
      </nav>
      {sub && (
        <div className={styles.sub} role="menu">
          {sub.children.map((c) => (
            <Link key={c.href} href={c.href} className={path === c.href ? styles.active : ""}>{c.label}</Link>
          ))}
        </div>
      )}
    </header>
  );
}
