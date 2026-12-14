
import mongoose from "mongoose";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import admin from "../config/firebaseAdmin.js";
import users from "../Modals/Auth.js";
import OtpChallenge from "../Modals/OtpChallenge.js";
import { sendLoginOtp } from "../utils/email.js";

const getFirebaseUser = async (req) => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    const error = new Error("Firebase authentication required");
    error.statusCode = 401;
    throw error;
  }

  let decoded;

  try {
    decoded = await admin.auth().verifyIdToken(header.split(" ")[1]);
  } catch (firebaseError) {
    console.error(
      "FIREBASE TOKEN VERIFICATION ERROR:",
      firebaseError.code,
      firebaseError.message
    );

    const error = new Error("Invalid Firebase authentication token");
    error.statusCode = 401;
    throw error;
  }

  if (!decoded.uid || !decoded.email || decoded.email_verified !== true) {
    const error = new Error("A verified Google account is required");
    error.statusCode = 403;
    throw error;
  }

  return decoded;
};

const getDeviceHash = (deviceId) =>
  crypto
    .createHmac("sha256", process.env.OTP_JWT_SECRET)
    .update(deviceId)
    .digest("hex");

const getOtpHash = (otp, challengeId) =>
  crypto
    .createHmac("sha256", process.env.OTP_JWT_SECRET)
    .update(`${challengeId}:${otp}`)
    .digest("hex");
    const getOtpSecretFingerprint = () =>
  crypto
    .createHash("sha256")
    .update(process.env.OTP_JWT_SECRET || "")
    .digest("hex")
    .slice(0, 12);

const issueSession = (user, deviceHash) =>
  jwt.sign(
    { uid: user.firebaseUid, deviceHash },
    process.env.OTP_JWT_SECRET,
    { expiresIn: "12h" }
  );

export const login = async (req, res) => {
  let challenge = null;
  let stage = "initialization";

  try {
    console.log("===== LOGIN ROUTE HIT =====");
    console.log("OTP SECRET CHECK:", {
  present: Boolean(process.env.OTP_JWT_SECRET),
  length: process.env.OTP_JWT_SECRET?.length || 0,
});

    if (!process.env.OTP_JWT_SECRET) {
      throw new Error("OTP_JWT_SECRET is not configured");
    }

    stage = "Firebase verification";
    const firebaseUser = await getFirebaseUser(req);

    const { deviceId, name, image } = req.body;

    if (
      typeof deviceId !== "string" ||
      deviceId.length < 20 ||
      deviceId.length > 200
    ) {
      return res.status(400).json({
        message: "Invalid device identifier",
      });
    }

    stage = "User lookup";

    const email = firebaseUser.email.toLowerCase();

    let user = await users.findOne({
      firebaseUid: firebaseUser.uid,
    });

    if (!user) {
      user = await users.findOne({ email });

      if (user?.firebaseUid && user.firebaseUid !== firebaseUser.uid) {
        return res.status(401).json({
          message: "Account identity mismatch",
        });
      }

      if (!user) {
        user = await users.create({
          email,
          name: name || firebaseUser.name || "",
          image: image || firebaseUser.picture || "",
          firebaseUid: firebaseUser.uid,
        });
      } else {
        user.firebaseUid = firebaseUser.uid;
        await user.save();
      }
    }

    stage = "Device verification";

    const deviceHash = getDeviceHash(deviceId);
    const ipAddress = req.ip || "unknown";
    const userAgent = req.get("user-agent") || "Unknown browser";
    const now = new Date();

    const trustedDevices = Array.isArray(user.trustedDevices)
      ? user.trustedDevices
      : [];

    const trustedDevice = trustedDevices.find(
      (device) =>
        device.deviceHash === deviceHash &&
        device.expiresAt > now
    );

    if (trustedDevice) {
      trustedDevice.lastUsedAt = now;
      trustedDevice.userAgent = userAgent;
      trustedDevice.ipAddress = ipAddress;

      await user.save();

      return res.status(200).json({
        result: user,
        sessionToken: issueSession(user, deviceHash),
      });
    }

    stage = "OTP generation";

    const otp = crypto.randomInt(100000, 1000000).toString();

    challenge = await OtpChallenge.create({
      userId: user._id,
      firebaseUid: firebaseUser.uid,
      deviceHash,
      otpHash: "pending",
      expiresAt: new Date(now.getTime() + 10 * 60 * 1000),
      resendAfter: new Date(now.getTime() + 60 * 1000),
      ipAddress,
      userAgent,
    });

    challenge.otpHash = getOtpHash(
      otp,
      challenge._id.toString()
    );

    await challenge.save();
    console.log("OTP GENERATION DIAGNOSTIC:", {
  challengeId: challenge._id.toString(),
  secretFingerprint: getOtpSecretFingerprint(),
  otpHashLength: challenge.otpHash.length,
  otpHashFormatValid: /^[a-f0-9]{64}$/i.test(challenge.otpHash),
});

    stage = "OTP email delivery";

    await sendLoginOtp(email, otp);

    console.log("OTP email sent successfully");

    return res.status(200).json({
      requiresOtp: true,
      challengeId: challenge._id,
      maskedEmail: email.replace(/^(.{2}).*(@.*)$/, "$1***$2"),
      message: "Verification code sent to your email",
    });

  } catch (error) {
    console.error("LOGIN FAILED AT:", stage);
    console.error("LOGIN FULL ERROR:", error);

    if (challenge) {
      try {
        await OtpChallenge.findByIdAndDelete(challenge._id);
      } catch (cleanupError) {
        console.error("OTP cleanup failed:", cleanupError.message);
      }
    }

    const statusCode = error.statusCode || 500;

    return res.status(statusCode).json({
      message:
        statusCode === 401 || statusCode === 403
          ? error.message
          : "Unable to complete sign-in. Please try again.",

      debug: {
        stage,
        code: error.code || null,
      },
    });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    if (!process.env.OTP_JWT_SECRET) {
      throw new Error("OTP_JWT_SECRET is not configured");
    }

    const firebaseUser = await getFirebaseUser(req);

    const { challengeId, otp, deviceId } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(challengeId) ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp) ||
      typeof deviceId !== "string" ||
      deviceId.length < 20 ||
      deviceId.length > 200
    ) {
      return res.status(400).json({
        message: "Invalid verification details",
      });
    }

    const deviceHash = getDeviceHash(deviceId);

    const challenge = await OtpChallenge.findById(challengeId);

    if (
      !challenge ||
      challenge.expiresAt <= new Date() ||
      challenge.firebaseUid !== firebaseUser.uid ||
      challenge.deviceHash !== deviceHash
    ) {
      return res.status(400).json({
        message: "Verification code expired or invalid. Please sign in again.",
      });
    }

    // Do not reject OTP verification when the client IP changes.
// Firebase UID, device hash, OTP hash and expiry are still validated.
    if (challenge.attempts >= 5) {
      await OtpChallenge.findByIdAndDelete(challengeId);

      return res.status(429).json({
        message: "Too many incorrect attempts. Please sign in again.",
      });
    }
    console.log("OTP VERIFICATION DIAGNOSTIC:", {
  challengeId: challenge._id.toString(),
  secretFingerprint: getOtpSecretFingerprint(),
  otpHashLength: challenge.otpHash.length,
  otpHashFormatValid: /^[a-f0-9]{64}$/i.test(challenge.otpHash),
  attempts: challenge.attempts,
});


    const submittedHash = getOtpHash(otp, challengeId);
    const expectedHash = Buffer.from(challenge.otpHash, "hex");
    const actualHash = Buffer.from(submittedHash, "hex");

    if (
      expectedHash.length !== actualHash.length ||
      !crypto.timingSafeEqual(expectedHash, actualHash)
    ) {
      challenge.attempts += 1;
      await challenge.save();

      return res.status(400).json({
        message: `Incorrect code. ${5 - challenge.attempts} attempts remaining.`,
      });
    }

    const user = await users.findById(challenge.userId);

    if (!user || user.firebaseUid !== firebaseUser.uid) {
      return res.status(401).json({
        message: "Account verification failed",
      });
    }

    const now = new Date();
    const ipAddress = req.ip || "unknown";
    const userAgent = req.get("user-agent") || "Unknown browser";

    const trustedDevices = Array.isArray(user.trustedDevices)
      ? user.trustedDevices
      : [];

    user.trustedDevices = trustedDevices.filter(
      (device) =>
        device.expiresAt > now &&
        device.deviceHash !== deviceHash
    );

    user.trustedDevices.push({
      deviceHash,
      label: userAgent.slice(0, 120),
      userAgent,
      ipAddress,
      createdAt: now,
      lastUsedAt: now,
      expiresAt: new Date(
        now.getTime() + 30 * 24 * 60 * 60 * 1000
      ),
    });

    await user.save();

    await OtpChallenge.findByIdAndDelete(challengeId);

    return res.status(200).json({
      result: user,
      sessionToken: issueSession(user, deviceHash),
    });

  } catch (error) {
    console.error("OTP verification error:", error);

    return res.status(error.statusCode || 500).json({
      message:
        error.statusCode === 401 || error.statusCode === 403
          ? error.message
          : "Unable to verify the code. Please try again.",
    });
  }
};

export const updateprofile = async (req, res) => {
  const { id } = req.params;
  const { channelname, description } = req.body;

  if (
    !mongoose.Types.ObjectId.isValid(id) ||
    !req.authUser?._id.equals(id)
  ) {
    return res.status(403).json({
      message: "Profile update not permitted",
    });
  }

  try {
    const updatedUser = await users.findByIdAndUpdate(
      id,
      { $set: { channelname, description } },
      { new: true, runValidators: true }
    );

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Profile update error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};
