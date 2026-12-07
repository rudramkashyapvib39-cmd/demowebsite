import Link from "next/link";
import { Mail, Phone, MapPin, ExternalLink } from "lucide-react";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.f}>
      <div className={styles.grid}>
        <div>
          <h3>Motion Lab</h3>
          <p>VIT Chennai: biomechanics, motion analysis and human performance research.</p>
          <a className={styles.vit} href="https://vit.ac.in" target="_blank" rel="noopener noreferrer">
            <b>VIT</b> Vellore Institute of Technology <ExternalLink size={14} />
          </a>
        </div>
        <div>
          <h3>Quick links</h3>
          <Link href="/">Home</Link><Link href="/staff">Staff</Link><Link href="/services">Services</Link>
          <Link href="/registration/new">New Registration</Link>
          <Link href="/registration/existing">Track Registration</Link><Link href="/equipment">Equipment</Link><Link href="/activities">Activities</Link>
          <Link href="/login">Login / Portal</Link>
        </div>
        <div>
          <h3>Contact</h3>
          <p><MapPin size={16} /> VIT Chennai, Vandalur–Kelambakkam Road, Chennai 600127. Lab room: to be confirmed</p>
          <p><Mail size={16} /> <a href="mailto:">lab email: to be added</a></p>
          <p><Phone size={16} /> approved number: to be added</p>
        </div>
      </div>
      <p className={styles.copy}>© {new Date().getFullYear()} Motion Lab, VIT Chennai</p>
    </footer>
  );
}
