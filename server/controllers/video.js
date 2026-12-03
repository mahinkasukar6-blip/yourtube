
import subscriptionPlans from "../config/subscriptionPlans.js";
import path from "path";
import fs from "fs";
import video from "../Modals/video.js";
import DownloadHistory from "../Modals/DownloadHistory.js";

// ==========================================
// UPLOAD VIDEO
// ==========================================
export const uploadvideo = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "Please upload an MP4 video file only",
    });
  }

  try {
    const file = new video({
      videotitle: req.body.videotitle,
      description: req.body.description || "",
      filename: req.file.originalname,
      filepath: req.file.path.replace(/\\/g, "/"),
      filetype: req.file.mimetype,
      filesize: req.file.size,
      videochanel: req.body.videochanel,
      uploader: req.authUser._id,
    });

    await file.save();

    return res.status(201).json({
      message: "File uploaded successfully",
    });
  } catch (error) {
    console.error("Upload error:", error);

    return res.status(500).json({
      message: "Something went wrong",
    });
  }
};

// ==========================================
// GET ALL VIDEOS WITH UPLOADER DETAILS
// ==========================================
export const getallvideo = async (req, res) => {
  try {
    console.log("Fetching all videos...");

    const files = await video.find().populate({
      path: "uploader",
      select: "_id name email image",
    });

    console.log("Videos fetched:", files.length);

    return res.status(200).json(files);
  } catch (error) {
    console.error("VIDEO FETCH ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// ==========================================
// DOWNLOAD VIDEO
// ==========================================
export const downloadvideo = async (req, res) => {
  try {
    const { id } = req.params;

    const currentUser = req.authUser;

    console.log("DOWNLOAD USER:", {
      id: currentUser?._id,
      plan: currentUser?.subscriptionPlan,
      downloadsUsed: currentUser?.downloadsUsed,
      resetAt: currentUser?.downloadsResetAt,
    });

    if (!currentUser) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const currentVideo = await video.findById(id);

    if (!currentVideo) {
      return res.status(404).json({
        message: "Video not found",
      });
    }

    // Check subscription expiry
    if (
      currentUser.subscriptionPlan !== "Free" &&
      currentUser.subscriptionExpiresAt &&
      currentUser.subscriptionExpiresAt <= new Date()
    ) {
      currentUser.subscriptionPlan = "Free";
      currentUser.subscriptionExpiresAt = null;
      currentUser.downloadsUsed = 0;
      currentUser.downloadsResetAt = new Date();
    }

    // Reset download count after 30 days
    const now = new Date();
    const resetPeriod = 30 * 24 * 60 * 60 * 1000;
    const resetDate = new Date(currentUser.downloadsResetAt);

    if (isNaN(resetDate.getTime())) {
      currentUser.downloadsUsed = 0;
      currentUser.downloadsResetAt = now;
    } else if (now - resetDate >= resetPeriod) {
      currentUser.downloadsUsed = 0;
      currentUser.downloadsResetAt = now;
    }

    // Get plan download limit
    const plan =
      subscriptionPlans[currentUser.subscriptionPlan] ||
      subscriptionPlans.Free;

    if (currentUser.downloadsUsed >= plan.downloadLimit) {
      await currentUser.save();

      return res.status(403).json({
        message:
          "Your download limit has been reached. Please upgrade your plan.",
      });
    }

    // Find video file
    const filePath = path.resolve(
  process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads"),
  path.basename(currentVideo.filepath)
);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: "Video file not found on server",
      });
    }

    // Update download count
    currentUser.downloadsUsed += 1;
    await currentUser.save();

    // Save download history
    const downloadRecord = await DownloadHistory.create({
      userId: currentUser._id,
      videoId: currentVideo._id,
      videoTitle: currentVideo.videotitle,
      subscriptionPlan: currentUser.subscriptionPlan,
      fileSize: currentVideo.filesize || 0,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"] || "",
      status: "initiated",
    });

    // Send video and track completion
    return res.download(
      filePath,
      currentVideo.filename,
      async (err) => {
        try {
          await DownloadHistory.findByIdAndUpdate(
            downloadRecord._id,
            {
              status: err ? "failed" : "completed",
            }
          );
        } catch (historyError) {
          console.error(
            "Download history update error:",
            historyError
          );
        }

        if (err) {
          console.error("File download error:", err.message);
        }
      }
    );
  } catch (error) {
    console.error("Download error:", error);

    return res.status(500).json({
      message: "Download failed",
    });
  }
};

// ==========================================
// GET DOWNLOAD HISTORY
// ==========================================
export const getdownloadhistory = async (req, res) => {
  try {
    const history = await DownloadHistory.find({
      userId: req.authUser._id,
    }).sort({ downloadedAt: -1 });

    return res.status(200).json(history);
  } catch (error) {
    console.error("Download history error:", error);

    return res.status(500).json({
      message: "Failed to fetch download history",
    });
  }
};
