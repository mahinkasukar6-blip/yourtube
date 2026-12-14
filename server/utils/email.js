
import crypto from "crypto";

export const sendLoginOtp = async (email, otp) => {
  const apiKey = process.env.MAILJET_API_KEY;
  const secretKey = process.env.MAILJET_SECRET_KEY;

  if (!apiKey || !secretKey) {
    throw new Error("Mailjet credentials are not configured");
  }

  const response = await fetch(
    "https://api.mailjet.com/v3.1/send",
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(`${apiKey}:${secretKey}`).toString("base64"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        Messages: [
          {
            From: {
              Email: "mahinkasukar6@gmail.com",
              Name: "YourTube",
            },
            To: [{ Email: email }],
            Subject: "Your YourTube verification code",
            TextPart: `Your YourTube verification code is ${otp}. It expires in 10 minutes. If you did not request this code, ignore this email.`,
            HTMLPart: `<h2>YourTube verification</h2><p>Your verification code is:</p><h1>${otp}</h1><p>This code expires in 10 minutes.</p>`,
          },
        ],
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    console.error("MAILJET EMAIL ERROR:", result);
    throw new Error("Mailjet OTP delivery failed");
  }

  console.log("MAILJET OTP EMAIL SENT");
};
