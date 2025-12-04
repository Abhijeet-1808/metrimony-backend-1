const express = require("express");
const router = express.Router();
const { protectUser } = require("../Middlewares/authMiddleware");
const {
  addToShortlist,
  removeFromShortlist,
  getShortlisted,
} = require("../controller/shortlistController");

// Add profile to shortlist
router.post("/add", protectUser, addToShortlist);

// Remove profile from shortlist
router.delete("/remove/:profileId", protectUser, removeFromShortlist);

// Get all shortlisted profiles
router.get("/", protectUser, getShortlisted);

module.exports = router;
