const express = require("express");
const router = express.Router();
const { protect } = require("../Middlewares/authMiddleware");
const { getSettings, updateSettings } = require("../controller/usersetting");

router.get("/", protect, getSettings);
router.put("/", protect, updateSettings);
router.patch("/", protect, updateSettings); 


module.exports = router;
