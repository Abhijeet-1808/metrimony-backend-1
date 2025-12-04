const express = require("express");
const router = express.Router();

const devController = require("../controller/devController");

router.post("/seed-rajput", devController.seedRajputUsers);
router.post("/reset-dummy", devController.resetDummyProfiles);
router.post("/fix-missing-users", devController.fixMissingUsers);

module.exports = router;
