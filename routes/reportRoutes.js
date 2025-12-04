const express = require("express");
const router = express.Router();

const {
  createReport,
  getAllReports,
  updateReportStatus,
} = require("../controller/reportController");

const {
  protectUser,
  protectAdmin,
  authorizeRoles,
} = require("../Middlewares/authMiddleware");

router.post("/", protectUser, createReport);

router.get("/", protectAdmin, authorizeRoles("admin"), getAllReports);

router.put("/:reportId", protectAdmin, authorizeRoles("admin"), updateReportStatus);

module.exports = router;
