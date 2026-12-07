import PageHero from "../../components/PageHero/PageHero";
import Reveal from "../../components/Reveal/Reveal";
import Slideshow from "../../components/Slideshow/Slideshow";
import { activities } from "./activitiesData";

export const metadata = { title: "Activities – Motion Lab VIT Chennai" };

export default function ActivitiesPage() {
  return (
    <>
      <PageHero title="Activities" tag="Science in action." desc="Moments from sessions, workshops and experiments in the lab." />
      <section className="section">
        <Reveal><Slideshow slides={activities} /></Reveal>
      </section>
    </>
  );
}
