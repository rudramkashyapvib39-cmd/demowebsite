// SMS OTP delivery. Provider: Fast2SMS (India). Put your key in SMS_API_KEY.
// A key containing "DEMO" (or an empty key) runs in demo mode: no SMS is sent and,
// outside production, the code is returned to the page so you can test the flow.
export async function sendSmsOtp(phone, otp) {
  const key = String(process.env.SMS_API_KEY || "");
  const demo = !key || /demo/i.test(key);
  if (demo) {
    const reveal = process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_OTP === "true";
    return { delivered: false, demoMode: true, demoOtp: reveal ? otp : undefined };
  }
  const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
    method: "POST",
    headers: { authorization: key, "Content-Type": "application/json" },
    body: JSON.stringify({ route: "otp", variables_values: otp, numbers: phone }),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || d.return === false) throw new Error("Could not send the SMS. Please try again.");
  return { delivered: true, demoMode: false };
}
