import comment from "../Modals/comment.js";
import mongoose from "mongoose";
import video from "../Modals/video.js";
import Notification from "../Modals/Notification.js";

export const postcomment = async (req, res) => {
  try {
    const user = req.authUser;
    const { videoid, commentbody } = req.body;

    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!mongoose.isValidObjectId(videoid) || !commentbody?.trim()) {
      return res.status(400).json({
        message: "Valid video and comment are required",
      });
    }

    const currentVideo = await video.findById(videoid);
    if (!currentVideo) {
      return res.status(404).json({ message: "Video not found" });
    }

    const newComment = await comment.create({
      videoid,
      userid: user._id,
      commentbody: commentbody.trim(),
      usercommented: user.name || "Anonymous",
    });

    if (currentVideo.uploader.toString() !== user._id.toString()) {
      try {
        await Notification.create({
          recipient: currentVideo.uploader,
          actor: user._id,
          type: "comment",
          video: currentVideo._id,
          message: `commented on your video "${currentVideo.videotitle}"`,
        });
      } catch (error) {
        console.error("Comment notification error:", error);
      }
    }

    return res.status(200).json({ comment: true, result: newComment });
  } catch (error) {
    console.error("Post comment error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getallcomment = async (req, res) => {
  try {
    const { videoid } = req.params;

    if (!mongoose.isValidObjectId(videoid)) {
      return res.status(400).json({ message: "Invalid video ID" });
    }

    const comments = await comment.find({ videoid });
    return res.status(200).json(comments);
  } catch (error) {
    console.error("Get comments error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const deletecomment = async (req, res) => {
  try {
    const user = req.authUser;
    const { id } = req.params;

    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid comment ID" });
    }

    const deleted = await comment.findOneAndDelete({
      _id: id,
      userid: user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        message: "Comment not found or you are not allowed to delete it",
      });
    }

    return res.status(200).json({ comment: true });
  } catch (error) {
    console.error("Delete comment error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const editcomment = async (req, res) => {
  try {
    const user = req.authUser;
    const { id } = req.params;
    const { commentbody } = req.body;

    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!mongoose.isValidObjectId(id) || !commentbody?.trim()) {
      return res.status(400).json({
        message: "Valid comment ID and comment text are required",
      });
    }

    const updatedComment = await comment.findOneAndUpdate(
      { _id: id, userid: user._id },
      { $set: { commentbody: commentbody.trim() } },
      { new: true, runValidators: true }
    );

    if (!updatedComment) {
      return res.status(404).json({
        message: "Comment not found or you are not allowed to edit it",
      });
    }

    return res.status(200).json(updatedComment);
  } catch (error) {
    console.error("Edit comment error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
