const mongoose = require("mongoose");
const Preference = require("../models/preference");
const Profile = require("../models/profile");

// -------------------- GET USER PREFERENCE --------------------
const getUserPreference = async (req, res) => {
  try {
    const userId = req.user._id;
    const preference = await Preference.findOne({ userId });

    res.status(200).json({ preference: preference || {} });
  } catch (err) {
    console.error("Get Preference Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// -------------------- CREATE OR UPDATE PREFERENCE --------------------
const setUserPreference = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get logged-in user's profile
    const userProfile = await Profile.findOne({ userId });
    if (!userProfile) {
      return res.status(400).json({ message: "Complete your profile first" });
    }

    let {
      age,
      city,
      nativeCity,
      maritalStatus,
      qualification,
      occupation,
      hobbies,
    } = req.body;

    // Only validate age if provided
    if (age !== undefined && age !== null && age !== "") {
      const userAge = Number(age);
      if (isNaN(userAge) || userAge <= 0) {
        return res.status(400).json({ message: "Age must be a positive number" });
      }
      age = userAge;
    } else {
      age = undefined; // skip updating age if blank
    }

    // Normalize string fields (skip if blank)
    city = city?.trim() || undefined;
    nativeCity = nativeCity?.trim() || undefined;
    maritalStatus = maritalStatus?.trim() || undefined;
    qualification = qualification?.trim() || undefined;
    occupation = occupation?.trim() || undefined;

    // Normalize hobbies into array (optional)
    const hobbiesArray = hobbies
      ? Array.isArray(hobbies)
        ? hobbies.map(h => h.trim()).filter(Boolean)
        : hobbies.split(",").map(h => h.trim()).filter(Boolean)
      : undefined;

    // Set preferred gender opposite automatically
    let gender = "Other";
    if (userProfile.gender) {
      const g = userProfile.gender.toLowerCase();
      gender = g === "male" ? "Female" : g === "female" ? "Male" : "Other";
    }

    // Build update object dynamically (only include provided fields)
    const updateData = { gender };
    if (age !== undefined) updateData.age = age;
    if (city) updateData.city = city;
    if (nativeCity) updateData.nativeCity = nativeCity;
    if (maritalStatus) updateData.maritalStatus = maritalStatus;
    if (qualification) updateData.qualification = qualification;
    if (occupation) updateData.occupation = occupation;
    if (hobbiesArray) updateData.hobbies = hobbiesArray;

    // Upsert preference
    const updatedPreference = await Preference.findOneAndUpdate(
      { userId },
      { $set: updateData },
      { upsert: true, new: true }
    );

    res.status(200).json({
      message: "Preferences saved successfully",
      preference: updatedPreference,
    });
  } catch (err) {
    console.error("Set Preference Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


module.exports = {
  getUserPreference,
  setUserPreference,
};
