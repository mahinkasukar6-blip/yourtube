
import "dotenv/config";
import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";
import { v2 as cloudinary } from "cloudinary";
import Video from "./Modals/video.js";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const videoIds = [
  "6b0194901cde1c648d4f7b44",
  "6b081379c357e7786a249b25",
  "6b0da96124364c674064d0b1",
  "6b11abbd5f3c88a80687df18",
];

async function migrate() {
  await mongoose.connect(process.env.DB_URL);

  try {
    for (const id of videoIds) {
      const record = await Video.findById(id);

      if (!record) {
        console.log("Skipped: record not found", id);
        continue;
      }

      if (record.filepath.startsWith("https://res.cloudinary.com/")) {
        console.log("Already migrated:", record.videotitle);
        continue;
      }

      const timestamp = record.filepath.match(
        /\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}\.\d+Z/
      )?.[0];

      if (!timestamp) {
        console.log("Skipped: timestamp not found", record.videotitle);
        continue;
      }

      const files = fs.readdirSync("./uploads");
      const filename = files.find((file) =>
        file.startsWith(timestamp)
      );

      if (!filename) {
        console.log("Skipped: local file missing", record.videotitle);
        continue;
      }

      const filePath = path.resolve("./uploads", filename);

      console.log("Uploading:", record.videotitle);

      const uploaded = await cloudinary.uploader.upload(filePath, {
        resource_type: "video",
        folder: "yourtube/legacy",
        public_id: `legacy_${id}`,
      });

      const updated = await Video.updateOne(
        { _id: id, filepath: record.filepath },
        {
          $set: {
            filepath: uploaded.secure_url,
            filesize: uploaded.bytes,
          },
        }
      );

      if (updated.modifiedCount !== 1) {
        await cloudinary.uploader.destroy(uploaded.public_id, {
          resource_type: "video",
        });
        console.log("Database update failed:", record.videotitle);
        continue;
      }

      console.log("Migrated successfully:", record.videotitle);
    }
  } finally {
    await mongoose.disconnect();
  }
}

migrate().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
});
