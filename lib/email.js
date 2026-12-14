// Transactional email helper for email verification codes.
// Uses the Resend HTTP API when RESEND_API_KEY is set. Without it, runs in local demo mode.
export async function sendOtpEmail({ to, otp }) {
  const subject = "VIT MotionX – Email Verification Code";
  const text = `Your VIT MotionX verification code is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.`;

  if (process.env.RESEND_API_KEY) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM || "VIT MotionX <onboarding@resend.dev>", to: [to], subject, text }),
    });
    if (!res.ok) throw new Error("Unable to deliver the verification email.");
    return { delivered: true, demoMode: false };
  }
  // Demo code is only revealed outside production, or when ALLOW_DEMO_OTP=true is set explicitly.
  const reveal = process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_OTP === "true";
  return { delivered: false, demoMode: true, demoOtp: reveal ? otp : undefined };
}
