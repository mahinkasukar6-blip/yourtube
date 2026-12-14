import nodemailer from "nodemailer";

export const sendLoginOtp = async (email, otp) => {
  const emailUser = process.env.EMAIL_USER;
  const appPassword = process.env.EMAIL_APP_PASSWORD;

  if (!emailUser || !appPassword) {
    throw new Error("Gmail SMTP credentials are not configured");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: emailUser,
      pass: appPassword,
    },
  });

  await transporter.sendMail({
    from: `"YourTube" <${emailUser}>`,
    to: email,
    subject: "Your YourTube verification code",
    text: `Your YourTube verification code is ${otp}. It expires in 10 minutes. If you did not request this code, ignore this email.`,
    html: `
      <h2>YourTube verification</h2>
      <p>Your verification code is:</p>
      <h1>${otp}</h1>
      <p>This code expires in 10 minutes.</p>
      <p>If you did not request this code, ignore this email.</p>
    `,
  });

  console.log("GMAIL SMTP OTP EMAIL SENT");
};