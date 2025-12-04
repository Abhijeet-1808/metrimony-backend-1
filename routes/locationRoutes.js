const express = require("express");
const router = express.Router();
const locationController = require("../controller/locationController");

// ✅ Countries, States, Cities
router.get("/countries", locationController.getCountries); // Get all countries
router.get("/states/:countryCode", locationController.getStates); // Get states by country ISO
router.get("/cities/:countryCode/:stateCode", locationController.getCities); // Get cities by country & state ISO

// ✅ Save User Profile
router.post("/profile", locationController.saveUserProfile);

module.exports = router;
