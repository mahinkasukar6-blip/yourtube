import mongoose from "mongoose";
import video from "../Modals/video.js";
import like from "../Modals/like.js";
import Notification from "../Modals/Notification.js";

export const handlelike = async (req, res) => {
  const { videoId } = req.params;
  const userId = req.authUser?._id;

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

    const existingLike = await like.findOne({
      viewer: userId,
      videoid: videoId,
    });

    if (existingLike) {
      await like.findByIdAndDelete(existingLike._id);
      await video.findByIdAndUpdate(videoId, {
        $inc: { Like: -1 },
      });
      return res.status(200).json({ liked: false });
    }

    await like.create({ viewer: userId, videoid: videoId });
    await video.findByIdAndUpdate(videoId, {
      $inc: { Like: 1 },
    });

    if (currentVideo.uploader.toString() !== userId.toString()) {
      try {
        await Notification.create({
          recipient: currentVideo.uploader,
          actor: userId,
          type: "like",
          video: currentVideo._id,
          message: `liked your video "${currentVideo.videotitle}"`,
        });
      } catch (error) {
        console.error("Like notification error:", error);
      }
    }

    return res.status(200).json({ liked: true });
  } catch (error) {
    console.error("Like error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getallLikedVideo = async (req, res) => {
  try {
    const userId = req.authUser?._id;

    if (!userId) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const likevideo = await like
      .find({ viewer: userId })
      .populate({ path: "videoid", model: "videofiles" })
      .exec();

    return res.status(200).json(likevideo);
  } catch (error) {
    console.error("Get liked videos error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
