
import express from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import subscriptionPlans from "../config/subscriptionPlans.js";
import verifyYourTubeSession from "../middleware/verifyYourTubeSession.js";
import users from "../Modals/Auth.js";

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ==========================================
// 1. CREATE PAYMENT ORDER
// ==========================================
router.post("/create-order", verifyYourTubeSession, async (req, res) => {
  try {
    const { planName } = req.body;
    const plan = subscriptionPlans[planName];

    if (!plan || planName === "Free") {
      return res.status(400).json({ message: "Invalid plan selected" });
    }

    const order = await razorpay.orders.create({
      amount: plan.price * 100,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      notes: {
        planName,
        userId: req.authUser._id.toString(),
      },
    });

    return res.status(200).json({
      order,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error("Payment order error:", error);
    return res.status(500).json({ message: "Unable to create payment order" });
  }
});

// ==========================================
// 2. DEBUG CURRENT USER (NO PAYMENT REQUIRED)
// ==========================================
router.get("/debug-user", verifyYourTubeSession, async (req, res) => {
  try {
    const user = await users.findById(req.authUser._id);

    console.log("========== PAYMENT DEBUG ==========");
    console.log("USER ID:", req.authUser._id);
    console.log("EMAIL:", user?.email);
    console.log("DATABASE:", users.db.name);
    console.log("PLAN:", user?.subscriptionPlan);
    console.log("================================");

    return res.status(200).json({
      userId: req.authUser._id,
      email: user?.email,
      subscriptionPlan: user?.subscriptionPlan,
      downloadsUsed: user?.downloadsUsed,
      database: users.db.name,
    });
  } catch (error) {
    console.error("Debug user error:", error);
    return res.status(500).json({ message: "Debug request failed" });
  }
});

// ==========================================
// 3. VERIFY PAYMENT
// ==========================================
router.post("/verify", verifyYourTubeSession, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      planName,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature ||
      !planName
    ) {
      return res.status(400).json({
        message: "Missing payment verification details",
      });
    }

    const plan = subscriptionPlans[planName];

    if (!plan || planName === "Free") {
      return res.status(400).json({ message: "Invalid subscription plan" });
    }

    const userId = req.authUser._id.toString();

    // Verify payment signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const signatureBuffer = Buffer.from(razorpay_signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      signatureBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
    ) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    // Verify order
    const order = await razorpay.orders.fetch(razorpay_order_id);

    if (
      order.notes?.userId !== userId ||
      order.notes?.planName !== planName
    ) {
      return res.status(403).json({
        message: "Payment order does not belong to this user or plan",
      });
    }

    if (order.amount !== plan.price * 100 || order.currency !== "INR") {
      return res.status(400).json({ message: "Payment order amount mismatch" });
    }

    // Verify captured payment
    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== razorpay_order_id ||
      payment.status !== "captured" ||
      payment.amount !== plan.price * 100 ||
      payment.currency !== "INR"
    ) {
      return res.status(400).json({
        message: "Payment is not valid or not captured",
      });
    }

    // Prevent payment reuse
    if (req.authUser.razorpayPaymentId === razorpay_payment_id) {
      return res.status(409).json({
        message: "This payment has already been used",
      });
    }

    // ==========================================
    // UPDATE SUBSCRIPTION IN MONGODB
    // ==========================================
    const now = new Date();
    const expiryDate = new Date(now);
    expiryDate.setDate(expiryDate.getDate() + plan.durationDays);

    console.log("PAYMENT UPDATE TARGET ID:", userId);
    console.log("PAYMENT UPDATE PLAN:", planName);
    console.log("DATABASE:", users.db.name);

    const updatedUser = await users.findByIdAndUpdate(
      userId,
      {
        $set: {
          subscriptionPlan: planName,
          downloadsUsed: 0,
          downloadsResetAt: now,
          subscriptionExpiresAt: expiryDate,
          razorpayPaymentId: razorpay_payment_id,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedUser) {
      console.error("PAYMENT UPDATE FAILED - USER NOT FOUND:", userId);
      return res.status(404).json({
        message: "Payment verified, but user account was not found.",
      });
    }

    console.log("UPDATED USER FROM DATABASE:", {
      id: updatedUser._id,
      email: updatedUser.email,
      subscriptionPlan: updatedUser.subscriptionPlan,
      downloadsUsed: updatedUser.downloadsUsed,
      subscriptionExpiresAt: updatedUser.subscriptionExpiresAt,
      razorpayPaymentId: updatedUser.razorpayPaymentId,
    });

    if (updatedUser.subscriptionPlan !== planName) {
      return res.status(500).json({
        message: "Subscription update was not confirmed.",
      });
    }

    return res.status(200).json({
      message: "Payment verified and subscription activated successfully!",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Payment verification error:", error);
    return res.status(500).json({
      message: "Payment verification failed",
      error: error.message,
    });
  }
});

export default router;

// ==========================================
// 3. GET CURRENT USER SUBSCRIPTION
// ==========================================
router.get("/my-subscription", verifyYourTubeSession, async (req, res) => {
  try {
    const user = await users.findById(req.authUser._id).select(
      "subscriptionPlan downloadsUsed downloadsResetAt subscriptionExpiresAt"
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      subscriptionPlan: user.subscriptionPlan || "Free",
      downloadsUsed: user.downloadsUsed || 0,
      downloadsResetAt: user.downloadsResetAt,
      subscriptionExpiresAt: user.subscriptionExpiresAt,
    });
  } catch (error) {
    console.error("Subscription fetch error:", error);
    return res.status(500).json({
      message: "Unable to fetch subscription",
    });
  }
});
