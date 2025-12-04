const express = require("express");
const router = express.Router();
const { getUserDashboard } = require("../controller/dashboardController"); // match the export
const { protect } = require("../Middlewares/authMiddleware"); // JWT auth middleware

// GET /api/dashboard
router.get("/", protect, getUserDashboard);

module.exports = router;
