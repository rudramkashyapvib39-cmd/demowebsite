import StaffHero from "./StaffHero";
import StaffList from "./StaffList";

export const metadata = { title: "Our People – Motion Lab VIT Chennai" };

export default function StaffPage() {
  return (
    <>
      <StaffHero />
      <StaffList />
    </>
  );
}
