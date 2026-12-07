// Transactional email helper for Gmail OTP delivery.
// Uses Resend HTTP API when RESEND_API_KEY is configured in server env.
// Otherwise runs in safe local demo mode and returns demoOtp so local testing works without external SMTP.
export async function sendOtpEmail({ to, otp, purpose }) {
  const subject =
    purpose === "reset"
      ? "MotionX Lab – Password Reset Verification Code"
      : "MotionX Lab – Gmail Verification OTP";

  const text = `Your MotionX Lab verification code is: ${otp}\n\nThis OTP expires in 10 minutes. Do not share this code with anyone.`;

  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || "MotionX Lab <onboarding@resend.dev>",
        to: [to],
        subject,
        text,
      }),
    });
    if (!res.ok) {
      throw new Error("Unable to deliver OTP email via email provider.");
    }
    return { delivered: true, demoMode: false };
  }

  // Demo mode (no external email provider configured)
  return {
    delivered: false,
    demoMode: true,
    demoOtp: process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_OTP !== "false" ? otp : undefined,
  };
}
