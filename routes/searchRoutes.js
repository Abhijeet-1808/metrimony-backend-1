const express = require("express");
const router = express.Router();
const { searchProfiles, getSingleProfileDetails } = require("../controller/searchController");
const { protect } = require("../Middlewares/authMiddleware");

router.get("/profiles", protect, searchProfiles);
router.get("/profiles/:profileId", getSingleProfileDetails);

module.exports = router;
