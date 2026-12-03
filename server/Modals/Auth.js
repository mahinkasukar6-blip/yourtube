import mongoose from "mongoose";

const userschema = mongoose.Schema({
  email: { type: String, required: true },
  firebaseUid: { type: String, unique: true, sparse: true },
  name: { type: String },
  channelname: { type: String },
  description: { type: String },
  image: { type: String },
  joinedon: { type: Date, default: Date.now },

  // Subscription system
  subscriptionPlan: {
    type: String,
    enum: ["Free", "Bronze", "Silver", "Gold"],
    default: "Free",
  },

  // Download tracking
  downloadsUsed: {
    type: Number,
    default: 0,
  },

  downloadsResetAt: {
    type: Date,
    default: Date.now,
  },

  // Paid subscription expiry
  subscriptionExpiresAt: {
    type: Date,
    default: null,
  },

  // Razorpay payment tracking
  razorpayPaymentId: {
    type: String,
    default: null,
  },
  subscribedChannels: [
  {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
  },
],

});

export default mongoose.model("user", userschema);