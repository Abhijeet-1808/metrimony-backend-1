const mongoose = require("mongoose");
const User = require("../models/User");
const Profile = require("../models/profile");
const Connection = require("../models/Connection");
const Message = require("../models/message");

// Dashboard stats + optional search
exports.getUserDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch user info including hobbies
    const user = await User.findById(userId).select("firstName lastName gender hobbies");
    if (!user) return res.status(404).json({ message: "User not found" });

    // Fetch profile
    const profile = await Profile.findOne({ userId });
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    const profileId = profile._id;

    // Count connections using profileId
    const sentConnections = await Connection.countDocuments({ sender: profileId, status: "pending" });
    const receivedConnections = await Connection.countDocuments({ receiver: profileId, status: "pending" });
    const matches = await Connection.countDocuments({ 
      status: "accepted", 
      $or: [{ sender: profileId }, { receiver: profileId }] 
    });

    // Count unread messages using profileId
    const unreadMessages = await Message.countDocuments({ receiver: profileId, read: false });

    // Ensure hobbies array
    const hobbies = Array.isArray(user.hobbies) ? user.hobbies : [];

    // Optional search: find users by firstName, lastName, or hobbies
    const searchQuery = req.query.search || "";
    let searchResults = [];
    if (searchQuery) {
      const regex = new RegExp(searchQuery, "i");
      const otherProfiles = await Profile.find({
        _id: { $ne: profileId },
        $or: [
          { firstName: regex },
          { lastName: regex },
          { hobbies: { $in: [regex] } },
        ],
      }).select("firstName lastName gender hobbies");
      searchResults = otherProfiles;
    }

    // Return dashboard info
    return res.json({
      user: {
        firstName: user.firstName,
        lastName: user.lastName,
        gender: user.gender,
        hobbies,
        age: profile.age,
        dateOfBirth: profile.dateOfBirth,
        city: profile.city,
        nativeCity: profile.nativeCity,
        maritalStatus: profile.maritalStatus,
        subCommunity: profile.subCommunity || "—",
        highestQualification: profile.highestQualification,
        instituteName: profile.instituteName,
        occupation: profile.occupation,
        companyName: profile.companyName,
        bio: profile.bio,
        profilePictures: profile.profilePictures || []
      },
      sentConnections,
      receivedConnections,
      matches,
      unreadMessages,
      searchResults
    });

  } catch (err) {
    console.error("Dashboard API error:", err);
    res.status(500).json({ message: "Failed to load dashboard." });
  }
};
