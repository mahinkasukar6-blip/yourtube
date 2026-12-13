import mongoose from "mongoose";
import video from "../Modals/video.js";
import watchlater from "../Modals/watchlater.js";

export const handlewatchlater = async (req, res) => {
  const userId = req.authUser?._id;
  const { videoId } = req.params;

  if (!userId) {
    return res.status(401).json({ message: "Authentication required" });
  }

  if (!mongoose.isValidObjectId(videoId)) {
    return res.status(400).json({ message: "Invalid video ID" });
  }

  try {
    const currentVideo = await video.findById(videoId);
    if (!currentVideo) {
      return res.status(404).json({ message: "Video not found" });
    }

    const existing = await watchlater.findOne({
      viewer: userId,
      videoid: videoId,
    });

    if (existing) {
      await watchlater.findByIdAndDelete(existing._id);
      return res.status(200).json({ watchlater: false });
    }

    await watchlater.create({ viewer: userId, videoid: videoId });
    return res.status(200).json({ watchlater: true });
  } catch (error) {
    console.error("Watch later error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getallwatchlater = async (req, res) => {
  try {
    const userId = req.authUser?._id;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const watchlatervideo = await watchlater
      .find({ viewer: userId })
      .populate({ path: "videoid", model: "videofiles" })
      .exec();

    return res.status(200).json(watchlatervideo);
  } catch (error) {
    console.error("Get watch later error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
