import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || "smtp.gmail.com",
  port: Number(process.env.SMTP_PORT || 465),
  secure: process.env.SMTP_SECURE !== "false",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_APP_PASSWORD,
  },
});

export const sendLoginOtp = async (email, otp) => {
  if (!process.env.SMTP_USER || !process.env.SMTP_APP_PASSWORD) {
    throw new Error("SMTP credentials are not configured");
  }

  await transporter.sendMail({
    from: `"YourTube Security" <${process.env.SMTP_USER}>`,
    to: email,
    subject: "Your YourTube verification code",
    text: `Your YourTube verification code is ${otp}. It expires in 10 minutes. If you did not request this code, ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2>YourTube security verification</h2>
        <p>Use this code to verify your sign-in:</p>
        <h1 style="letter-spacing:8px">${otp}</h1>
        <p>This code expires in 10 minutes.</p>
      </div>
    `,
  });
};
