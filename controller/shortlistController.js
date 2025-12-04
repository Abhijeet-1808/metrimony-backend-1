const Shortlist = require("../models/Shortlist");
const Profile = require("../models/profile");

// Add profile to shortlist (idempotent)
exports.addToShortlist = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const { profileId } = req.body;

  if (!profileId) {
    return res.status(400).json({ message: "Profile ID is required" });
  }

  try {
    // Check if profile exists
    const profile = await Profile.findById(profileId);
    if (!profile) {
      return res.status(404).json({ message: "Profile not found" });
    }

    // Upsert (avoid 409 by ensuring only one entry per user-profile)
    const entry = await Shortlist.findOneAndUpdate(
      { user: userId, profile: profileId },
      { user: userId, profile: profileId },
      { upsert: true, new: true }
    );

    res.status(200).json({ message: "✅ Profile shortlisted", shortlist: entry });
  } catch (err) {
    console.error("❌ Error adding to shortlist:", err);
    res.status(500).json({ message: "Failed to shortlist profile" });
  }
};

// Remove profile from shortlist
exports.removeFromShortlist = async (req, res) => {
  const userId = req.user._id || req.user.id;
  const { profileId } = req.params;

  if (!profileId) {
    return res.status(400).json({ message: "Profile ID is required" });
  }

  try {
    const removed = await Shortlist.deleteOne({ user: userId, profile: profileId });
    if (removed.deletedCount === 0) {
      return res.status(404).json({ message: "Profile not found in shortlist" });
    }

    res.status(200).json({ message: "✅ Profile removed from shortlist" });
  } catch (err) {
    console.error(" Error removing from shortlist:", err);
    res.status(500).json({ message: "Failed to remove profile from shortlist" });
  }
};


exports.getShortlisted = async (req, res) => {
  const userId = req.user._id || req.user.id;

  try {
    const entries = await Shortlist.find({ user: userId }).populate("profile");

    const profiles = entries
      .map((entry) => entry.profile)
      .filter((profile) => profile !== null);

    res.status(200).json(profiles);
  } catch (err) {
    console.error("❌ Error fetching shortlisted profiles:", err);
    res.status(500).json({ message: "Failed to load shortlisted profiles" });
  }
};
