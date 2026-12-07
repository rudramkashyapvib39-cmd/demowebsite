import PageHero from "../../components/PageHero/PageHero";
import AdminPortal from "./AdminPortal";

export const metadata = { title: "Administrator Portal – Motion Lab VIT Chennai" };

export default function AdminPage() {
  return (
    <>
      <PageHero
        title="Administrator Portal"
        tag="Protected laboratory operations."
        desc="Review registrations, approve or reschedule appointment requests, and monitor security audit logs."
      />
      <AdminPortal />
    </>
  );
}
