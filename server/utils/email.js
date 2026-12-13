
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendLoginOtp = async (email, otp) => {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  const { data, error } = await resend.emails.send({
    from: "YourTube <onboarding@resend.dev>",
    to: email,
    subject: "Your YourTube verification code",
    text: `Your YourTube verification code is ${otp}. It expires in 10 minutes. If you did not request this code, ignore this email.`,
    html: `<h2>YourTube verification</h2>
      <p>Your verification code is:</p>
      <h1>${otp}</h1>
      <p>This code expires in 10 minutes.</p>`,
  });

  if (error) {
    console.error("RESEND EMAIL ERROR:", error);
    throw new Error(error.message || "OTP email delivery failed");
  }

  console.log("OTP EMAIL SENT:", data?.id);
};
