
import express from "express";
import {
  getallvideo,
  uploadvideo,
  downloadvideo,
  getdownloadhistory,
} from "../controllers/video.js";
import upload from "../filehelper/filehelper.js";
import verifyFirebaseToken from "../middleware/verifyFirebaseToken.js";

const routes = express.Router();

routes.post(
  "/upload",
  verifyFirebaseToken,
  upload.single("file"),
  uploadvideo
);

routes.get("/getall", getallvideo);

routes.get(
  "/download/:id",
  verifyFirebaseToken,
  downloadvideo
);

// Get logged-in user's download history
routes.get(
  "/download-history",
  verifyFirebaseToken,
  getdownloadhistory
);

export default routes;
