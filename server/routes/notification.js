
import express from "express";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/notification.js";

const router = express.Router();

router.get("/", verifyYourTubeSession, getNotifications);
router.patch("/read-all", verifyYourTubeSession, markAllNotificationsRead);
router.patch("/:id/read", verifyYourTubeSession, markNotificationRead);

export default router;
