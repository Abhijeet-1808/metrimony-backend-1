const express = require("express");
const router = express.Router();

const { getAllUserInterests } = require("../controller/intrestController");
const { protectAdmin, authorizeRoles } = require("../Middlewares/authMiddleware");

router.get("/", protectAdmin, authorizeRoles("admin"), getAllUserInterests);

module.exports = router;
