import mongoose from "mongoose";

const videoSchema = new mongoose.Schema(
  {
    videotitle: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      default: "",
    },
    filename: {
      type: String,
      required: true,
    },
    filetype: {
      type: String,
      required: true,
    },
    filepath: {
      type: String,
      required: true,
    },
    filesize: {
      type: Number,
      required: true,
    },
    videochanel: {
      type: String,
      required: true,
    },
    Like: {
      type: Number,
      default: 0,
    },
    views: {
      type: Number,
      default: 0,
    },
    uploader: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("videofiles", videoSchema, "videofiles");