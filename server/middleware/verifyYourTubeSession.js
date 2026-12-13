import jwt from "jsonwebtoken";
import admin from "../config/firebaseAdmin.js";
import users from "../Modals/Auth.js";

const verifyYourTubeSession = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    const sessionToken = req.headers["x-yourtube-session"];

    if (!authorization?.startsWith("Bearer ") || !sessionToken) {
      return res.status(401).json({
        code: "SESSION_REAUTH_REQUIRED",
        message: "Complete email verification to continue",
      });
    }

    const firebaseUser = await admin.auth().verifyIdToken(
      authorization.split(" ")[1]
    );

    if (!firebaseUser.uid || !firebaseUser.email || !firebaseUser.email_verified) {
      return res.status(401).json({
        message: "Verified Google account required",
      });
    }

    const session = jwt.verify(
      sessionToken,
      process.env.OTP_JWT_SECRET
    );

    if (session.uid !== firebaseUser.uid || !session.deviceHash) {
      return res.status(401).json({
        message: "Invalid YourTube session",
      });
    }

    const user = await users.findOne({
      firebaseUid: firebaseUser.uid,
    });

    if (!user) {
      return res.status(401).json({
        message: "User account not found",
      });
    }

    const now = new Date();

    const trustedDevice = user.trustedDevices.find(
      (device) =>
        device.deviceHash === session.deviceHash &&
        device.expiresAt > now
    );

    if (!trustedDevice) {
      return res.status(401).json({
        code: "DEVICE_NOT_TRUSTED",
        message: "This device is no longer trusted. Please sign in again.",
      });
    }

    if (trustedDevice.ipAddress !== (req.ip || "unknown")) {
      return res.status(401).json({
        code: "IP_CHANGED_REAUTH",
        message: "Your network changed. Please verify your device again.",
      });
    }

    trustedDevice.lastUsedAt = now;
    await user.save();

    req.authUser = user;
    req.firebaseUser = firebaseUser;

    return next();
  } catch (error) {
    console.error("YourTube session error:", error.message);

    return res.status(401).json({
      code: "SESSION_REAUTH_REQUIRED",
      message: "YourTube session expired or is invalid. Please sign in again.",
    });
  }
};

export default verifyYourTubeSession;
