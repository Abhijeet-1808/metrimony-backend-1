const express = require("express");
const router = express.Router();
const { getUserPreference, setUserPreference } = require("../controller/preferenceController");
const { protectUser } = require("../Middlewares/authMiddleware"); // ensure user is logged in

// GET /api/preferences -> get logged in user preference
router.get("/", protectUser, getUserPreference);

// POST /api/preferences -> create or update logged in user preference
router.post("/", protectUser, setUserPreference);

module.exports = router;
