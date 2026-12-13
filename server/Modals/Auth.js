import mongoose from "mongoose";

const trustedDeviceSchema = new mongoose.Schema({
  deviceHash: { type: String, required: true },
  label: { type: String, default: "Unknown device" },
  userAgent: String,
  ipAddress: String,
  createdAt: { type: Date, default: Date.now },
  lastUsedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

const userschema = mongoose.Schema({
  email: { type: String, required: true },
  firebaseUid: { type: String, unique: true, sparse: true },
  name: { type: String },
  channelname: { type: String },
  description: { type: String },
  image: { type: String },
  joinedon: { type: Date, default: Date.now },

  subscriptionPlan: {
    type: String,
    enum: ["Free", "Bronze", "Silver", "Gold"],
    default: "Free",
  },
  downloadsUsed: { type: Number, default: 0 },
  downloadsResetAt: { type: Date, default: Date.now },
  subscriptionExpiresAt: { type: Date, default: null },
  razorpayPaymentId: { type: String, default: null },

  subscribedChannels: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  }],

  trustedDevices: [trustedDeviceSchema],
});

export default mongoose.model("user", userschema);
