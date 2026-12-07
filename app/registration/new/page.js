import PageHero from "../../../components/PageHero/PageHero";
import Reveal from "../../../components/Reveal/Reveal";
import RegistrationForm from "./RegistrationForm";

export const metadata = { title: "New Registration – Motion Lab" };

export default function NewRegistrationPage() {
  return (
    <>
      <PageHero title="New Registration" tag="Book your visit." desc="Fill in your details, choose a service and pay securely." />
      <Reveal><RegistrationForm /></Reveal>
    </>
  );
}
