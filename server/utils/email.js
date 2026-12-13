export const sendLoginOtp = async (email, otp) => {
  const apiKey = process.env.BREVO_API_KEY;

  if (!apiKey) {
    throw new Error("BREVO_API_KEY is not configured");
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "accept": "application/json",
      "api-key": apiKey,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: "YourTube",
        email: "mahinkasukar6@gmail.com",
      },
      to: [{ email }],
      subject: "Your YourTube verification code",
      textContent: `Your YourTube verification code is ${otp}. It expires in 10 minutes. If you did not request this code, ignore this email.`,
      htmlContent: `<h2>YourTube verification</h2>
        <p>Your verification code is:</p>
        <h1>${otp}</h1>
        <p>This code expires in 10 minutes.</p>`,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    console.error("BREVO EMAIL ERROR:", result);
    throw new Error(result.message || "OTP email delivery failed");
  }

  console.log("BREVO OTP EMAIL SENT:", result.messageId);
};
