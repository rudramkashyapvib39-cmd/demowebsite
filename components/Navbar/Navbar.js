"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, ChevronDown, ArrowUpRight } from "lucide-react";
import { navLinks } from "../../lib/navLinks";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className={styles.bar}>
      {/* Reserved space on the top-left for the Motion Lab logo.
          To add your logo, place it at public/images/logo.png and render:
          <img src="/images/logo.png" alt="Motion Lab VIT Chennai" className={styles.logoImg} /> */}
      <Link href="/" className={styles.brand} aria-label="Motion Lab VIT Chennai home" onClick={close}>
        <span className={styles.logoSpace} aria-hidden="true" />
      </Link>
      <button className={styles.burger} onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
        {open ? <X /> : <Menu />}
      </button>
      <nav className={`${styles.nav} ${open ? styles.show : ""}`} aria-label="Main">
        {navLinks.map((l) =>
          l.children ? (
            <div key={l.label} className={styles.dd}>
              <button
                type="button"
                className={`${styles.ddBtn} ${l.children.some((c) => path === c.href) ? styles.active : ""}`}
                aria-haspopup="true"
              >
                {l.label} <ChevronDown size={15} className={styles.chev} />
              </button>
              <div className={styles.menu}>
                {l.children.map((c) => (
                  <Link key={c.href} href={c.href} onClick={close} className={path === c.href ? styles.active : ""}>
                    <span>{c.label}</span>
                    <ArrowUpRight size={14} className={styles.ddArrow} />
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <Link key={l.href} href={l.href} onClick={close} className={path === l.href ? styles.active : ""}>{l.label}</Link>
          )
        )}
        <Link href="/contact" className={styles.cta} onClick={close}>Contact</Link>
      </nav>
    </header>
  );
}
