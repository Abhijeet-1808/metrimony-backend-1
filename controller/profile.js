const mongoose = require("mongoose");
const Profile = require("../models/profile");

// -------------------- GET PROFILE BY ID --------------------
const getProfileById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid profile ID" });

    const profile = await Profile.findById(id).populate(
      "userId",
      "firstName lastName email gender"
    );

    if (!profile) return res.status(404).json({ message: "Profile not found" });

    res.status(200).json({ profile });
  } catch (error) {
    console.error("getProfileById error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// -------------------- GET OR CREATE PROFILE BY USER ID --------------------
const getProfileByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId))
      return res.status(400).json({ message: "Invalid user ID" });

    const profile = await Profile.findOneAndUpdate(
      { userId },
      {
        $setOnInsert: {
          firstName: "",
          lastName: "",
          age: 0,
          gender: "Other", // ✅ valid enum
          dateOfBirth: new Date(),
          profileFor: "",
          city: "",
          nativeCity: "",
          maritalStatus: "Single",
          highestQualification: "",
          occupation: "",
          subCaste: "",
          profilePictures: [],
          isProfileComplete: false,
        },
      },
      { new: true, upsert: true }
    ).populate("userId", "firstName lastName email gender");

    res.status(200).json({ profile });
  } catch (error) {
    console.error("getProfileByUserId error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// -------------------- CREATE PROFILE (Safe) --------------------
const createProfile = async (req, res) => {
  try {
    const profile = await Profile.findOneAndUpdate(
      { userId: req.user._id },
      {
        $setOnInsert: {
          firstName: "",
          lastName: "",
          age: 0,
          gender: "Other",
          dateOfBirth: new Date(),
          profileFor: "",
          city: "",
          nativeCity: "",
          maritalStatus: "Single",
          highestQualification: "",
          occupation: "",
          subCaste: "",
          profilePictures: [],
          isProfileComplete: false,
        },
      },
      { new: true, upsert: true }
    );

    res.status(200).json({ profile });
  } catch (err) {
    console.error("createProfile error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// -------------------- UPDATE FULL PROFILE --------------------
const updateFullProfile = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id))
      return res.status(400).json({ message: "Invalid profile ID" });

    const profile = await Profile.findById(id);
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    if (profile.userId.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Unauthorized" });

    // Update only provided fields
    Object.keys(req.body).forEach((key) => {
      if (req.body[key] !== undefined && req.body[key] !== "") {
        profile[key] = req.body[key];
      }
    });

    // Ensure gender is valid
    if (!["Male", "Female", "Other"].includes(profile.gender)) {
      profile.gender = "Other";
    }

    // PROFILE COMPLETENESS CHECK
    const requiredFields = [
      "firstName",
      "lastName",
      "age",
      "gender",
      "dateOfBirth",
      "profileFor",
      "city",
      "maritalStatus",
      "highestQualification",
      "occupation",
      "subCaste",
    ];

    profile.isProfileComplete = requiredFields.every(
      (field) => profile[field] !== undefined && profile[field] !== "" && profile[field] !== null
    );

    await profile.save();

    res.status(200).json({
      message: "✅ Profile updated successfully",
      profile,
      isProfileComplete: profile.isProfileComplete,
    });
  } catch (err) {
    console.error("updateFullProfile error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

module.exports = {
  getProfileById,
  getProfileByUserId,
  createProfile,
  updateFullProfile,
};
