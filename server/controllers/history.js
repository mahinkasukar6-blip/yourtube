import mongoose from "mongoose";
import video from "../Modals/video.js";
import history from "../Modals/history.js";

export const handlehistory = async (req, res) => {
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

    await history.create({ viewer: userId, videoid: videoId });
    await video.findByIdAndUpdate(videoId, { $inc: { views: 1 } });

    return res.status(200).json({ history: true });
  } catch (error) {
    console.error("Save history error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const handleview = async (req, res) => {
  const { videoId } = req.params;

  if (!mongoose.isValidObjectId(videoId)) {
    return res.status(400).json({ message: "Invalid video ID" });
  }

  try {
    const updatedVideo = await video.findByIdAndUpdate(
      videoId,
      { $inc: { views: 1 } },
      { new: true }
    );

    if (!updatedVideo) {
      return res.status(404).json({ message: "Video not found" });
    }

    return res.status(200).json({ views: updatedVideo.views });
  } catch (error) {
    console.error("Update view count error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getallhistoryVideo = async (req, res) => {
  try {
    const userId = req.authUser?._id;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const historyvideo = await history
      .find({ viewer: userId })
      .populate({ path: "videoid", model: "videofiles" })
      .exec();

    return res.status(200).json(historyvideo);
  } catch (error) {
    console.error("Get history error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
