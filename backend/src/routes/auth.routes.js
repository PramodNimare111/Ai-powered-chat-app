import express from "express";
import {
  sendSignupOtp,
  verifySignupOtp,
  login,
  logout,
  updateProfile,
  updateAutoReply,
} from "../controllers/auth.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";
import { arcjetProtection } from "../middleware/arcjet.middleware.js";

const router = express.Router();

router.use(arcjetProtection);

router.post("/signup/send-otp", sendSignupOtp);
router.post("/signup/verify-otp", verifySignupOtp);
router.post("/login", login);
router.post("/logout", logout);

router.put("/update-profile", protectRoute, updateProfile);
router.put("/update-auto-reply", protectRoute, updateAutoReply);
router.get("/check", protectRoute, (req, res) => res.status(200).json(req.user));

export default router;