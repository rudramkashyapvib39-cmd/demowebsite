import PageHero from "../../components/PageHero/PageHero";
import Reveal from "../../components/Reveal/Reveal";
import { equipment } from "./equipmentData";
import EquipmentRow from "./EquipmentRow";
import styles from "./equipment.module.css";

export const metadata = { title: "Equipment – Motion Lab VIT Chennai" };

export default function EquipmentPage() {
  return (
    <>
      <PageHero title="Equipment" tag="Precision instruments." desc="Scroll to see every instrument in the lab." />
      <section className={styles.list}>
        {equipment.map((e, i) => (
          <Reveal key={e.name}><EquipmentRow item={e} flip={false} index={i} /></Reveal>
        ))}
      </section>
    </>
  );
}
