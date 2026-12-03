import mongoose from "mongoose";

const downloadHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    required: true,
  },

  videoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "video",
    required: true,
  },

  videoTitle: {
    type: String,
    required: true,
  },

  downloadedAt: {
    type: Date,
    default: Date.now,
  },

  subscriptionPlan: {
    type: String,
    enum: ["Free", "Bronze", "Silver", "Gold"],
    required: true,
  },

  fileSize: {
    type: Number,
    default: 0,
  },

  ipAddress: {
    type: String,
    default: "",
  },

  userAgent: {
    type: String,
    default: "",
  },

  status: {
    type: String,
    enum: ["initiated", "completed", "failed"],
    default: "initiated",
  },
});

export default mongoose.model("DownloadHistory", downloadHistorySchema);