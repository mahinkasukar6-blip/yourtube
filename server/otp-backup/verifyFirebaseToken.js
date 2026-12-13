
import admin from "../config/firebaseAdmin.js";
import users from "../Modals/Auth.js";

const verifyFirebaseToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentication required",
      });
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Authentication token missing",
      });
    }

    // Verify Firebase token
    const decoded = await admin.auth().verifyIdToken(token);

    if (!decoded.uid || !decoded.email || decoded.email_verified !== true) {
      return res.status(401).json({
        message: "Verified Google account required",
      });
    }

    // First, find user using Firebase UID
    let user = await users.findOne({
      firebaseUid: decoded.uid,
    });

    // If not linked, find existing account using verified email
    if (!user) {
      user = await users.findOne({
        email: decoded.email,
      });

      if (!user) {
        return res.status(401).json({
          message: "User not found. Please log in again.",
        });
      }

      // Prevent linking an account to a different Firebase identity
      if (user.firebaseUid && user.firebaseUid !== decoded.uid) {
        return res.status(401).json({
          message: "User authentication mismatch.",
        });
      }

      if (!user.firebaseUid) {
        user.firebaseUid = decoded.uid;
        await user.save();
      }
    }

    req.authUser = user;
    req.firebaseUser = decoded;

    return next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired authentication token",
    });
  }
};

export default verifyFirebaseToken;
