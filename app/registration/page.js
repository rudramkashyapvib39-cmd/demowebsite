import PageHero from "../../components/PageHero/PageHero";
import Portal from "./Portal";

export const metadata = { title: "Registration – VIT MotionX" };

export default function RegistrationPage() {
  return (
    <>
      <PageHero
        title="Registration"
        tag="Book a lab service and track it here."
        desc="Log in with your phone number, register for a service, pay securely, and see all your registrations on this page."
      />
      <Portal />
    </>
  );
}
