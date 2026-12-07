import PageHero from "../../components/PageHero/PageHero";
import Reveal from "../../components/Reveal/Reveal";
import { getNotifications } from "./getNotifications";
import NotificationList from "./NotificationList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications – Motion Lab VIT Chennai" };

export default async function NotificationPage() {
  const items = await getNotifications();
  return (
    <>
      <PageHero title="Notifications" tag="Latest from the lab." desc="Announcements, schedule changes and registration updates." />
      <section className="section"><Reveal><NotificationList items={items} /></Reveal></section>
    </>
  );
}
