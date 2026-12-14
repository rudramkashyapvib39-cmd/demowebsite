import PageHero from "../../components/PageHero/PageHero";
import AdminPortal from "./AdminPortal";

export const metadata = { title: "Administrator Portal – Motion Lab VIT Chennai" };

export default function AdminPage() {
  return (
    <>
      <PageHero
        title="Admin Portal"
        tag="Services, slots, approvals and data."
        desc="Log in with your admin ID and password to manage services, slots and registrations, and to view stored data."
      />
      <AdminPortal />
    </>
  );
}
