
import { v2 as cloudinary } from "cloudinary";
import subscriptionPlans from "../config/subscriptionPlans.js";
import path from "path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import fs from "fs";
import video from "../Modals/video.js";
import DownloadHistory from "../Modals/DownloadHistory.js";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ==========================================
// UPLOAD VIDEO
// ==========================================

export const uploadvideo = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "Please upload an MP4 video file only",
    });
  }

  let cloudinaryResult = null;

  try {
    cloudinaryResult = await cloudinary.uploader.upload(req.file.path, {
      resource_type: "video",
      folder: "yourtube",
    });

    const file = new video({
      videotitle: req.body.videotitle,
      description: req.body.description || "",
      filename: req.file.originalname,
      filepath: cloudinaryResult.secure_url,
      filetype: req.file.mimetype,
      filesize: cloudinaryResult.bytes,
      videochanel: req.body.videochanel,
      uploader: req.authUser._id,
    });

    await file.save();

    return res.status(201).json({
      message: "File uploaded successfully",
    });
  } catch (error) {
    console.error("Cloudinary upload error:", error);

    if (cloudinaryResult?.public_id) {
      try {
        await cloudinary.uploader.destroy(cloudinaryResult.public_id, {
          resource_type: "video",
        });
      } catch (cleanupError) {
        console.error("Cloudinary cleanup error:", cleanupError);
      }
    }

    return res.status(500).json({
      message: "Video upload failed",
    });
  } finally {
    try {
      await fs.promises.unlink(req.file.path);
    } catch (cleanupError) {
      if (cleanupError.code !== "ENOENT") {
        console.error("Temporary file cleanup error:", cleanupError);
      }
    }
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
  let downloadRecord = null;
  let downloadStream = null;

  try {
    const { id } = req.params;
    const currentUser = req.authUser;

    console.log("DOWNLOAD REQUEST:", id);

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
      new Date(currentUser.subscriptionExpiresAt) <= new Date()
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

    if (
      !currentUser.downloadsResetAt ||
      Number.isNaN(resetDate.getTime()) ||
      now - resetDate >= resetPeriod
    ) {
      currentUser.downloadsUsed = 0;
      currentUser.downloadsResetAt = now;
    }

    const downloadsUsed = Number(currentUser.downloadsUsed || 0);

    const plan =
      subscriptionPlans[currentUser.subscriptionPlan] ||
      subscriptionPlans.Free;

    if (downloadsUsed >= plan.downloadLimit) {
      await currentUser.save();

      return res.status(403).json({
        message:
          "Your download limit has been reached. Please upgrade your plan.",
      });
    }

    // Read the stored video location
    const storedPath = String(currentVideo.filepath || "").trim();

    if (!storedPath) {
      return res.status(404).json({
        message: "Video storage path is missing",
      });
    }

    let contentLength = null;
    let contentType = currentVideo.filetype || "video/mp4";

    // ==========================================
    // CLOUDINARY DOWNLOAD
    // ==========================================

    if (/^https?:\/\//i.test(storedPath)) {
      let cloudinaryUrl;

      try {
        cloudinaryUrl = new URL(storedPath);
      } catch {
        return res.status(400).json({
          message: "Invalid video storage URL",
        });
      }

      if (cloudinaryUrl.hostname !== "res.cloudinary.com") {
        return res.status(400).json({
          message: "Invalid Cloudinary video URL",
        });
      }

      console.log("FETCHING CLOUDINARY VIDEO:", storedPath);

      const upstream = await fetch(storedPath, {
        redirect: "follow",
      });

      if (!upstream.ok || !upstream.body) {
        console.error(
          "CLOUDINARY DOWNLOAD ERROR:",
          upstream.status,
          upstream.statusText
        );

        return res.status(502).json({
          message: `Cloudinary download failed (${upstream.status})`,
        });
      }

      downloadStream = Readable.fromWeb(upstream.body);

      contentLength = upstream.headers.get("content-length");

      contentType =
        upstream.headers.get("content-type") ||
        contentType;
    } else {
      // ==========================================
      // LOCAL FILE DOWNLOAD FALLBACK
      // ==========================================

      const normalizedPath = storedPath.replace(/\\/g, "/");

      const filePath = path.resolve(
        process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads"),
        path.basename(normalizedPath)
      );

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          message: "Local video file not found",
        });
      }

      downloadStream = fs.createReadStream(filePath);
      contentLength = fs.statSync(filePath).size;
    }

    // ==========================================
    // SAVE DOWNLOAD HISTORY
    // ==========================================

    downloadRecord = await DownloadHistory.create({
      userId: currentUser._id,
      videoId: currentVideo._id,
      videoTitle: currentVideo.videotitle,
      subscriptionPlan: currentUser.subscriptionPlan,
      fileSize: currentVideo.filesize || 0,
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"] || "",
      status: "initiated",
    });

    // Prepare download filename
    const downloadFilename = String(
      currentVideo.filename || "video.mp4"
    ).replace(/[\\/\r\n"]/g, "_");

    res.attachment(downloadFilename);
    res.setHeader("Content-Type", contentType);

    if (
      contentLength &&
      /^\d+$/.test(String(contentLength))
    ) {
      res.setHeader("Content-Length", String(contentLength));
    }

    // ==========================================
    // STREAM VIDEO TO BROWSER
    // ==========================================

    await pipeline(downloadStream, res);

    // Count download after successful streaming
    currentUser.downloadsUsed =
      Number(currentUser.downloadsUsed || 0) + 1;

    await currentUser.save();

    // Mark download history completed
    await DownloadHistory.findByIdAndUpdate(
      downloadRecord._id,
      {
        status: "completed",
      }
    );

    console.log("DOWNLOAD COMPLETED:", currentVideo._id);

  } catch (error) {
    console.error("DOWNLOAD ERROR:", error);

    if (downloadRecord) {
      try {
        await DownloadHistory.findByIdAndUpdate(
          downloadRecord._id,
          {
            status: "failed",
          }
        );
      } catch (historyError) {
        console.error("Download history update error:", historyError);
      }
    }

    if (!res.headersSent) {
      return res.status(500).json({
        message: "Download failed",
      });
    }

    if (!res.destroyed) {
      res.destroy(error);
    }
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
