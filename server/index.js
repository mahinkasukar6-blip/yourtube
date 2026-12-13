
import "dotenv/config";
import notificationRoutes from "./routes/notification.js";


import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import path from "path";
import fs from "fs";

import userroutes from "./routes/auth.js";
import videoroutes from "./routes/video.js";
import paymentroutes from "./routes/payment.js";
import subscriptionRoutes from "./routes/subscription.js";
import likeroutes from "./routes/like.js";
import watchlaterroutes from "./routes/watchlater.js";
import historyrroutes from "./routes/history.js";
import commentroutes from "./routes/comment.js";

import zegoAssistant from "./utils/zegoServerAssistant.cjs";

const { generateToken04 } = zegoAssistant;

const app = express();

app.set("trust proxy", 1);


// Server configuration
const PORT = process.env.PORT || 5000;
const DBURL = process.env.DB_URL;

// CORS configuration
app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-YourTube-Session"],
  })
);

// Body parsing
app.use(express.json({ limit: "30mb" }));
app.use(express.urlencoded({ limit: "30mb", extended: true }));

// Upload directory
const uploadDirectory =
  process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads");

if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

app.use("/uploads", express.static(uploadDirectory));

// Subscription routes
app.use("/subscription", subscriptionRoutes);

// Home route
app.get("/", (req, res) => {
  res.send("YourTube backend is working");
});

// Application routes

app.use("/user", userroutes);
app.use("/video", videoroutes);
app.use("/payment", paymentroutes);
app.use("/like", likeroutes);
app.use("/watch", watchlaterroutes);
app.use("/history", historyrroutes);
app.use("/comment", commentroutes);
app.use("/notifications", notificationRoutes);
// Zego token route
app.get("/zego/token", (req, res) => {
  try {
    const appID = Number(process.env.ZEGO_APP_ID);
    const serverSecret = process.env.ZEGO_SERVER_SECRET;

    const userID = req.query.userID;
    const roomID = req.query.roomID;

    console.log("ZEGO ENV CHECK:", {
      appIdLoaded: Boolean(appID),
      appIdNumeric: Number.isFinite(appID),
      secretLoaded: Boolean(serverSecret),
    });

    if (!appID || !Number.isFinite(appID) || !serverSecret) {
      return res.status(500).json({
        error: "Zego credentials are missing",
      });
    }

    if (
      typeof userID !== "string" ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(userID) ||
      typeof roomID !== "string" ||
      !/^[a-zA-Z0-9_-]{1,64}$/.test(roomID)
    ) {
      return res.status(400).json({
        error: "Invalid userID or roomID",
      });
    }

    const payload = JSON.stringify({
      room_id: roomID,
      privilege: {
        1: 1,
        2: 1,
      },
      stream_id_list: null,
    });

    const token = generateToken04(
      appID,
      userID,
      serverSecret,
      3600,
      payload
    );

    res.set("Cache-Control", "no-store");

    return res.json({
      token,
      appID,
    });
  } catch (error) {
    console.error("Zego token error:", error.message);

    return res.status(500).json({
      error: "Unable to generate Zego token",
    });
  }
});

// Start server
if (!DBURL) {
  console.error("DB_URL is missing from environment variables");
  process.exit(1);
}

mongoose
  .connect(DBURL)
  .then(() => {
    console.log("MongoDB connected");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  });
