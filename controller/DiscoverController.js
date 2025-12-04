const mongoose = require("mongoose");
const Profile = require("../models/profile");
const Preference = require("../models/preference");
const Connection = require("../models/Connection");
const Shortlist = require("../models/Shortlist");

const getDiscoverProfiles = async (req, res) => {
  try {
    const currentUserId = req.user?._id?.toString();
    if (!currentUserId) {
      return res.status(401).json({ message: "Not authorized" });
    }

    // Fetch current user's profile
    const myProfile = await Profile.findOne({ userId: currentUserId }).lean();

    // ✅ If new user or profile incomplete → return empty results instead of 400
    if (!myProfile || !myProfile.isProfileComplete) {
      return res.status(200).json({
        paginatedProfiles: [],
        page: parseInt(req.query.page) || 1,
        totalProfiles: 0,
      });
    }

    const myPreference = await Preference.findOne({ userId: currentUserId }).lean();

    // Base query: exclude self
    const query = { isProfileComplete: true, userId: { $ne: currentUserId } };

    // Gender filter
    if (myProfile.gender && ["male", "female"].includes(myProfile.gender.toLowerCase())) {
      const oppositeGender = myProfile.gender.toLowerCase() === "male" ? "female" : "male";
      query.gender = new RegExp(`^${oppositeGender}$`, "i");
    }

    // Age filter
    if (myPreference?.age && !isNaN(myPreference.age)) {
      query.age = { $gte: myPreference.age - 5, $lte: myPreference.age + 5 };
    }

    // Fetch profiles
    let profiles = await Profile.find(query)
      .populate(
        "userId",
        "firstName lastName email hobbies city nativeCity maritalStatus occupation highestQualification profilePictures"
      )
      .lean();

    // Fetch connections
    const connections = await Connection.find({
      $or: [{ sender: currentUserId }, { receiver: currentUserId }],
    }).lean();

    const connectedMap = {};
    connections.forEach((c) => {
      const senderId = c?.sender?.toString();
      const receiverId = c?.receiver?.toString();

      if (senderId === currentUserId && receiverId) {
        connectedMap[receiverId] = c.status;
      } else if (receiverId === currentUserId && senderId) {
        connectedMap[senderId] = c.status;
      }
    });

    // Shortlisted profiles
    const shortlisted = await Shortlist.find({ user: currentUserId }).lean();
    const shortlistedIds = shortlisted
      .map((s) => s?.profile?.toString())
      .filter(Boolean);

    // Compute scores
    profiles = profiles.map((p) => {
      const userIdKey = p?.userId?._id?.toString();
      const status = userIdKey ? connectedMap[userIdKey] || null : null;

      let score = 0;
      if (myProfile.age && p.age) score += Math.max(0, 10 - Math.abs(myProfile.age - p.age));
      if (myPreference?.city && p.city && myPreference.city === p.city) score += 5;
      if (myPreference?.nativeCity && p.nativeCity && myPreference.nativeCity === p.nativeCity) score += 3;
      if (myPreference?.maritalStatus && p.maritalStatus && myPreference.maritalStatus === p.maritalStatus) score += 3;
      if (myPreference?.occupation && p.occupation && myPreference.occupation === p.occupation) score += 2;
      if (myPreference?.qualification && p.highestQualification && myPreference.qualification === p.highestQualification)
        score += 2;

      const commonHobbies =
        Array.isArray(myProfile.hobbies) && Array.isArray(p.hobbies)
          ? myProfile.hobbies.filter((h) => p.hobbies.includes(h))
          : [];
      score += commonHobbies.length * 1.5;

      return {
        ...p,
        score,
        shortlisted: p?._id ? shortlistedIds.includes(p._id.toString()) : false,
        connectionStatus: status,
        canConnect: status !== "pending" && status !== "accepted",
        profilePictures: Array.isArray(p.userId?.profilePictures) ? p.userId.profilePictures : [],
        userId: userIdKey,
      };
    });

    // Sort profiles
    profiles.sort((a, b) => b.score - a.score);

    // Pagination
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.max(1, parseInt(req.query.limit) || 10);
    const startIndex = (page - 1) * limit;
    const paginatedProfiles = profiles.slice(startIndex, startIndex + limit);

    res.json({
      paginatedProfiles,
      page,
      totalProfiles: profiles.length,
    });
  } catch (err) {
    console.error("Discover Controller Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

module.exports = getDiscoverProfiles;
