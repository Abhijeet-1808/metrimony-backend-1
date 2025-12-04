const express = require("express");
const router = express.Router();
const {
  getProfileById,
  getProfileByUserId,
  createProfile,
  updateFullProfile,
} = require("../controller/profile"); // make sure folder name is correct
const { protectUser } = require("../Middlewares/authMiddleware");

// -------------------- Routes --------------------

// GET profile by profile ID (optional)
router.get("/by-id/:id", protectUser, getProfileById);

// GET profile by user ID (own profile)
router.get("/user/:userId", protectUser, getProfileByUserId);

// CREATE profile (if not exists)
router.post("/create", protectUser, createProfile);

// UPDATE full profile by profile ID
router.patch("/update/full/:id", protectUser, updateFullProfile);

module.exports = router;
