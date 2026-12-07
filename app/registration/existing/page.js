import PageHero from "../../../components/PageHero/PageHero";
import Reveal from "../../../components/Reveal/Reveal";
import TrackForm from "./TrackForm";

export const metadata = { title: "Existing Registration – Motion Lab" };

export default function ExistingPage() {
  return (
    <>
      <PageHero title="Existing Registration" tag="Track your application." desc="Enter your application number to see your visit and entry status." />
      <Reveal><TrackForm /></Reveal>
    </>
  );
}
