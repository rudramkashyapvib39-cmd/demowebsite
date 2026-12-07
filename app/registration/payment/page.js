import PageHero from "../../../components/PageHero/PageHero";
import PaymentOptions from "./PaymentOptions";

export const metadata = { title: "Payment – Motion Lab" };

export default function PaymentPage() {
  return (
    <>
      <PageHero title="Payment" tag="Secure checkout." desc="Choose how you want to pay. Payments are processed by Razorpay." />
      <PaymentOptions />
    </>
  );
}
