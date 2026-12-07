import Link from "next/link";
import PageHero from "../../components/PageHero/PageHero";
import Reveal from "../../components/Reveal/Reveal";
import styles from "./registration.module.css";

export const metadata = { title: "Registration – Motion Lab VIT Chennai" };

export default function RegistrationPage() {
  return (
    <>
      <PageHero
        title="Registration"
        tag="Book a lab session or track your status."
        desc="Sign in with your verified Gmail account to register for laboratory services, submit appointment preferences, pay securely, and download your certificate."
      />
      <div className={`${styles.wrap} ${styles.wide}`}>
        <div className={styles.choices}>
          <Reveal>
            <Link href="/login" className={styles.choice}>
              <h2>1. Login / Gmail Sign Up</h2>
              <p>Sign in with Gmail + password, or create an account using Gmail OTP verification.</p>
            </Link>
          </Reveal>
          <Reveal delay={90}>
            <Link href="/registration/new" className={styles.choice}>
              <h2>2. New Registration</h2>
              <p>Select a lab service, pick preferred appointment slots, review charges, and pay online.</p>
            </Link>
          </Reveal>
          <Reveal delay={180}>
            <Link href="/registration/existing" className={styles.choice}>
              <h2>3. Existing Registration</h2>
              <p>Verify the security CAPTCHA with your Registration ID to view status and download PDF.</p>
            </Link>
          </Reveal>
        </div>
      </div>
    </>
  );
}
