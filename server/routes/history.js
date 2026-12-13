import express from "express";
import {
  getallhistoryVideo,
  handlehistory,
  handleview,
} from "../controllers/history.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";

const routes = express.Router();

routes.get("/:userId", verifyYourTubeSession, getallhistoryVideo);
routes.post("/views/:videoId", handleview);
routes.post("/:videoId", verifyYourTubeSession, handlehistory);

export default routes;
