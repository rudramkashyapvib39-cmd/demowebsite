import Link from "next/link";
import { ArrowRight, Clock, Info } from "lucide-react";
import PageHero from "../../components/PageHero/PageHero";
import Reveal from "../../components/Reveal/Reveal";
import { getServices } from "../../lib/store";
import { formatInr } from "../../lib/servicesData";
import styles from "./services.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Services – Motion Lab VIT Chennai" };

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <>
      <PageHero
        title="Laboratory Services"
        tag="Precision testing & biomechanical evaluation."
        desc="Explore our offered laboratory services, transparent charges, and session details before booking."
      />
      <section className={styles.wrap} aria-label="Services offered">
        <div className={styles.list}>
          {services.map((svc, idx) => (
            <Reveal key={svc.id} delay={idx * 70}>
              <article className={styles.card}>
                <div className={styles.info}>
                  <div>
                    <div className={styles.topRow}>
                      <h2>{svc.name}</h2>
                      <span className={styles.price}>{formatInr(svc.fee_paise)}</span>
                    </div>
                    <p className={styles.meta}>
                      <span><Clock size={14} /> {svc.duration || "45 mins"}</span>
                      {svc.preparation && <span><Info size={14} /> {svc.preparation}</span>}
                    </p>
                    <p className={styles.desc}>{svc.description}</p>
                  </div>
                  <div className={styles.actions}>
                    <Link href={`/registration/new?serviceId=${svc.id}`} className={styles.btn}>
                      Register for this service <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
                <div className={styles.photoBox}>
                  {svc.photo ? (
                    <img src={svc.photo} alt={svc.name} loading="lazy" />
                  ) : (
                    <div className={styles.fallback}>{svc.name}</div>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
