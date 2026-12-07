import PageHero from "../../components/PageHero/PageHero";
import Reveal from "../../components/Reveal/Reveal";
import { Mail, Phone, MapPin, Globe } from "lucide-react";
import styles from "./contact.module.css";

export const metadata = { title: "Contact – Motion Lab VIT Chennai" };

const rows = [
  { Icon: MapPin, label: "Address", text: "Motion Lab, VIT Chennai, Vandalur–Kelambakkam Road, Chennai 600127 (building and room to be confirmed)" },
  { Icon: Mail, label: "Email", text: "Lab email to be added", href: "" },
  { Icon: Phone, label: "Phone", text: "Approved number to be added", href: "" },
  { Icon: Globe, label: "VIT website", text: "vit.ac.in", href: "https://vit.ac.in" },
];

export default function ContactPage() {
  return (
    <>
      <PageHero title="Contact" tag="Get in touch." desc="Reach the Motion Lab team for visits, collaborations and enquiries." />
      <section className="section">
        <div className={styles.grid}>
          {rows.map(({ Icon, label, text, href }, i) => (
            <Reveal key={label} delay={i * 100}>
              <div className={styles.card}><span><Icon size={22} /></span><h3>{label}</h3>
                {href ? <a href={href} target="_blank" rel="noopener noreferrer">{text}</a> : <p>{text}</p>}</div>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
