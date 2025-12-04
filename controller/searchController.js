const User = require("../models/User");
const mongoose = require("mongoose");
const Profile = require("../models/profile");
exports.searchProfiles = async (req, res, next) => {
  try {
    const {
      gender,
      minAge,
      maxAge,
      maritalStatus,
      diet,
      city,
      subCommunity,
      highestQualification,
      occupation,
      income,
      limit = 10,
      page = 1
    } = req.query;

    const query = {};

    if (gender) query.gender = gender;
    if (maritalStatus) query.maritalStatus = maritalStatus;
    if (diet) query.diet = diet;
    if (city) query.city = city;
    if (subCommunity) query.subCommunity = subCommunity;
    if (highestQualification) query.highestQualification = highestQualification;
    if (occupation) query.occupation = occupation;
    if (income) query.income = income;

    const currentYear = new Date().getFullYear();
    if (minAge || maxAge) {
      query.birthYear = {};
      if (minAge) query.birthYear.$lte = currentYear - parseInt(minAge);
      if (maxAge) query.birthYear.$gte = currentYear - parseInt(maxAge);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const profiles = await User.find(query)
      .select("-password")
      .limit(parseInt(limit))
      .skip(skip);

    res.status(200).json({ total: profiles.length, profiles });

  } catch (error) {
    console.error("Search error:", error);
    res.status(500).json({ message: "Server Error during profile search." });
  }
};



exports.getSingleProfileDetails = async (req, res, next) => {
  try {
    const { profileId } = req.params;

    let profile;


    if (mongoose.Types.ObjectId.isValid(profileId)) {
      profile = await Profile.findById(profileId)
        .populate({
          path: "userId",
          select: "firstName lastName gender dateOfBirth email mobileNo"
        })
        .select("-__v");
    }

    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    res.status(200).json(profile);

  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).json({ message: "Server Error while fetching profile." });
  }
};