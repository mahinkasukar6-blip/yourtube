import mongoose from "mongoose";

const otpChallengeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    required: true,
    index: true,
  },
  firebaseUid: {
    type: String,
    required: true,
  },
  deviceHash: {
    type: String,
    required: true,
  },
  otpHash: {
    type: String,
    required: true,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  expiresAt: {
    type: Date,
    required: true,
    expires: 0,
  },
  resendAfter: {
    type: Date,
    required: true,
  },
  ipAddress: String,
  userAgent: String,
});

export default mongoose.model("OtpChallenge", otpChallengeSchema);
