
import express from "express";
import mongoose from "mongoose";
import subscriptionPlans from "../config/subscriptionPlans.js";
import users from "../Modals/Auth.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";
import Notification from "../Modals/Notification.js";

const router = express.Router();

// Get subscription plans
router.get("/plans", (req, res) => {
  return res.status(200).json(subscriptionPlans);
});

// Subscribe to a channel
router.post(
  "/subscribe/:channelId",
  verifyYourTubeSession,
  async (req, res) => {
    try {
      const { channelId } = req.params;
      const userId = req.authUser?._id;

      console.log("Subscribe request:", { userId, channelId });

      if (!userId) {
        return res.status(401).json({
          message: "User authentication failed",
        });
      }

      if (!mongoose.isValidObjectId(channelId)) {
        return res.status(400).json({
          message: "Invalid channel ID",
          receivedChannelId: channelId,
        });
      }

      if (userId.toString() === channelId.toString()) {
        return res.status(400).json({
          message: "You cannot subscribe to your own channel",
        });
      }

      const channel = await users.findById(channelId);
      const wasAlreadySubscribed = (
  req.authUser.subscribedChannels || []
).some(
  (id) => id.toString() === channelId.toString()
);

      if (!channel) {
        return res.status(404).json({
          message: "Channel not found",
        });
      }

      const updatedUser = await users.findByIdAndUpdate(
        userId,
        {
          $addToSet: {
            subscribedChannels: channel._id,
          },
        },
        { new: true }
      );

      if (!updatedUser) {
        return res.status(404).json({
          message: "Logged-in user not found",
        });
      }
      if (!wasAlreadySubscribed) {
  try {
    await Notification.create({
      recipient: channel._id,
      actor: userId,
      type: "subscribe",
      message: `${req.authUser.name || "Someone"} subscribed to your channel`,
    });
  } catch (notificationError) {
    console.error("Subscription notification error:", notificationError);
  }
}

      return res.status(200).json({
        message: "Subscribed successfully",
        isSubscribed: true,
      });
    } catch (error) {
      console.error("Subscribe error:", error);

      return res.status(500).json({
        message: "Subscription failed",
        error: error.message,
      });
    }
  }
);

// Unsubscribe from a channel
router.delete(
  "/unsubscribe/:channelId",
  verifyYourTubeSession,
  async (req, res) => {
    try {
      const { channelId } = req.params;
      const userId = req.authUser?._id;

      if (!userId) {
        return res.status(401).json({
          message: "User authentication failed",
        });
      }

      if (!mongoose.isValidObjectId(channelId)) {
        return res.status(400).json({
          message: "Invalid channel ID",
        });
      }

      await users.findByIdAndUpdate(userId, {
        $pull: {
          subscribedChannels: new mongoose.Types.ObjectId(channelId),
        },
      });

      return res.status(200).json({
        message: "Unsubscribed successfully",
        isSubscribed: false,
      });
    } catch (error) {
      console.error("Unsubscribe error:", error);

      return res.status(500).json({
        message: "Unsubscribe failed",
      });
    }
  }
);

// Check subscription status
router.get(
  "/status/:channelId",
  verifyYourTubeSession,
  async (req, res) => {
    try {
      const { channelId } = req.params;
      const userId = req.authUser?._id;

      if (!userId) {
        return res.status(401).json({
          message: "User authentication failed",
        });
      }

      if (!mongoose.isValidObjectId(channelId)) {
        return res.status(400).json({
          message: "Invalid channel ID",
        });
      }

      const user = await users.findById(userId);

      const isSubscribed =
        user?.subscribedChannels?.some(
          (id) => id.toString() === channelId.toString()
        ) || false;

      return res.status(200).json({ isSubscribed });
    } catch (error) {
      console.error("Subscription status error:", error);

      return res.status(500).json({
        message: "Unable to check subscription",
      });
    }
  }
);
// Get all subscribed channels and their videos
router.get("/my-channels", verifyYourTubeSession, async (req, res) => {
  try {
    const userId = req.authUser?._id;

    if (!userId) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const user = await users
      .findById(userId)
      .populate({
        path: "subscribedChannels",
        select: "_id name channelname image",
      });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json(user.subscribedChannels || []);
  } catch (error) {
    console.error("My subscribed channels error:", error);

    return res.status(500).json({
      message: "Failed to fetch subscribed channels",
    });
  }
});

export default router;
