import express from "express";
import {
  handlelike,
  getallLikedVideo,
} from "../controllers/like.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";

const routes = express.Router();

routes.get("/:userId", verifyYourTubeSession, getallLikedVideo);
routes.post("/:videoId", verifyYourTubeSession, handlelike);

export default routes;
