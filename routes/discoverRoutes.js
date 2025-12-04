const express = require("express");
const router = express.Router();
const getDiscoverProfiles = require("../controller/DiscoverController"); 
const { protectUser } = require("../Middlewares/authMiddleware");

// GET /api/discover
router.get("/", protectUser, getDiscoverProfiles);

module.exports = router;
