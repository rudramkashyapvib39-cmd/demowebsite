import PageHero from "../../components/PageHero/PageHero";
import AuthPortal from "./AuthPortal";

export const metadata = { title: "Login & Account Portal – Motion Lab VIT Chennai" };

export default function LoginPage() {
  return (
    <>
      <PageHero
        title="Account Portal"
        tag="Secure Gmail authentication."
        desc="Sign in, verify your Gmail via OTP, reset your password, or download your registration confirmation certificates."
      />
      <AuthPortal />
    </>
  );
}
