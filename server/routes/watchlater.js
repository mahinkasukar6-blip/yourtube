import express from "express";
import {
  getallwatchlater,
  handlewatchlater,
} from "../controllers/watchlater.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";

const routes = express.Router();

routes.get("/:userId", verifyYourTubeSession, getallwatchlater);
routes.post("/:videoId", verifyYourTubeSession, handlewatchlater);

export default routes;
