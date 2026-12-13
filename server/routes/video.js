
import express from "express";
import {
  getallvideo,
  uploadvideo,
  downloadvideo,
  getdownloadhistory,
} from "../controllers/video.js";
import upload from "../filehelper/filehelper.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";

const routes = express.Router();

routes.post(
  "/upload",
  verifyYourTubeSession,
  upload.single("file"),
  uploadvideo
);

routes.get("/getall", getallvideo);

routes.get(
  "/download/:id",
  verifyYourTubeSession,
  downloadvideo
);

// Get logged-in user's download history
routes.get(
  "/download-history",
  verifyYourTubeSession,
  getdownloadhistory
);

export default routes;
