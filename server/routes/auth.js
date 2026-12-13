import express from "express";
import {
  login,
  verifyOtp,
  updateprofile,
} from "../controllers/auth.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";

const routes = express.Router();

routes.post("/login", login);
routes.post("/verify-otp", verifyOtp);
routes.patch("/update/:id", verifyYourTubeSession, updateprofile);

export default routes;
