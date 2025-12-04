const express = require("express");
const router = express.Router();
const {
  createUserProfile,
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  searchUsers,
  getUserDashboard   // ⬅️ import here
} = require("../controller/user");

const { protectUser } = require("../Middlewares/authMiddleware");

// User routes
router.post("/", createUserProfile); 
router.get("/me", protectUser, getUserProfile); 
router.put("/me", protectUser, updateUserProfile); 
router.get("/", protectUser, getAllUsers); 
router.get("/search", protectUser, searchUsers); 

// 🚀 Dashboard Route
router.get("/dashboard", protectUser, getUserDashboard);

module.exports = router;

