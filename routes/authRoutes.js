// routes/authRoutes.js
const express = require("express");
const router = express.Router();
const authController = require("../controller/authController"); // controller path
const { protectUser } = require("../Middlewares/authMiddleware"); // optional middleware

// ✅ Authentication routes
router.post("/register", authController.registerUser);
router.post("/login", authController.loginUser);
router.post("/logout", protectUser, authController.logoutUser);

// ✅ Email verification
router.post("/verify-email", authController.verifyEmail);
router.post("/resend-otp", authController.resendEmailOtp);

// ✅ Password reset
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);

module.exports = router;
