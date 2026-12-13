import express from "express";
import {
  deletecomment,
  getallcomment,
  postcomment,
  editcomment,
} from "../controllers/comment.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";

const routes = express.Router();

routes.get("/:videoid", getallcomment);
routes.post("/postcomment", verifyYourTubeSession, postcomment);
routes.delete("/deletecomment/:id", verifyYourTubeSession, deletecomment);
routes.post("/editcomment/:id", verifyYourTubeSession, editcomment);

export default routes;
