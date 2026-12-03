import multer from "multer";
import path from "path";
import fs from "fs";

// Use persistent storage directory when configured
const uploadDirectory =
  process.env.UPLOAD_DIR || path.resolve(process.cwd(), "uploads");

// Create directory if it does not exist
if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const safeFilename = path.basename(file.originalname);

    cb(
      null,
      new Date().toISOString().replace(/:/g, "-") +
        "-" +
        safeFilename
    );
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype === "video/mp4") {
    cb(null, true);
  } else {
    cb(null, false);
  }
};

const upload = multer({
  storage,
  fileFilter,
});

export default upload;