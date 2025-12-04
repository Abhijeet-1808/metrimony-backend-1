const express = require("express");
const router = express.Router();

const {
  registerAdmin,
  loginAdmin,
  logoutAdmin,
  getAllAdmins,
  getAdminById,
  updateAdmin,
  deleteAdmin,
  getDashboardStats,
  getTopProfiles,
  getAllUsers,
  getUserById,
  updateUserById,
  deleteUser,
  searchUsers,
  getAdminNotifications,
} = require("../controller/adminController");

const { getAllUserInterests } = require("../controller/intrestController");
const { getAllConnections } = require("../controller/ConnectionController");
const { getAllReports, updateReportStatus } = require("../controller/reportController");
const { getAllAdminRoles, updateAdminRole } = require("../controller/settingsController");
const { getAllMessages } = require("../controller/messageController"); 

const { protectAdmin, authorizeRoles } = require("../Middlewares/authMiddleware");

// Admin Auth
router.post("/register", registerAdmin);
router.post("/login", loginAdmin);
router.post("/logout", protectAdmin, authorizeRoles("admin"), logoutAdmin);

// Dashboard
router.get("/dashboard-stats", protectAdmin, authorizeRoles("admin"), getDashboardStats);
router.get("/top-profiles", protectAdmin, authorizeRoles("admin"), getTopProfiles);

// Users
router.get("/users", protectAdmin, authorizeRoles("admin"), getAllUsers);
router.get("/users/:id", protectAdmin, authorizeRoles("admin"), getUserById);
router.put("/users/:id", protectAdmin, authorizeRoles("admin"), updateUserById);
router.delete("/users/:id", protectAdmin, authorizeRoles("admin"), deleteUser);
router.get("/search-users", protectAdmin, authorizeRoles("admin"), searchUsers);

// Interests, Connections, Messages
router.get("/interests", protectAdmin, authorizeRoles("admin"), getAllUserInterests);
router.get("/connections", protectAdmin, authorizeRoles("admin"), getAllConnections);
router.get("/messages", protectAdmin, authorizeRoles("admin"), getAllMessages); // ✅ ADDED

// Reports
router.get("/reports", protectAdmin, authorizeRoles("admin"), getAllReports);
router.put("/reports/:reportId", protectAdmin, authorizeRoles("admin"), updateReportStatus);

// Admin Settings
router.get("/settings/admins", protectAdmin, authorizeRoles("admin"), getAllAdminRoles);
router.put("/settings/admins/role", protectAdmin, authorizeRoles("admin"), updateAdminRole);

// ✅ Notifications
router.get("/notifications", protectAdmin, authorizeRoles("admin"), getAdminNotifications);

// Admin CRUD
router.get("/", protectAdmin, authorizeRoles("admin"), getAllAdmins);
router.put("/:id", protectAdmin, authorizeRoles("admin"), updateAdmin);
router.delete("/:id", protectAdmin, authorizeRoles("admin"), deleteAdmin);
router.get("/:id", protectAdmin, authorizeRoles("admin"), getAdminById); 

module.exports = router;
