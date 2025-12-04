const Settings = require("../models/setting");

// GET SETTINGS
exports.getSettings = async (req, res) => {
  try {
    // Ensure userId is defined
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized: userId missing" });
    }

    // Find existing settings
    let settings = await Settings.findOne({ userId });

    // If settings do not exist, create defaults
    if (!settings) {
      settings = new Settings({
        userId,
        showProfileToConnectionsOnly: true,
        hideIncomeUntilAccepted: true,
        restrictContactDetails: true,
        emailAlerts: true,
        smsUpdates: false,
        matchSuggestionFrequency: "weekly",
      });
      await settings.save();
    }

    res.status(200).json(settings);
  } catch (err) {
    console.error("⚠️ Get Settings Error:", err);
    res.status(500).json({ message: "Failed to load settings." });
  }
};

// UPDATE SETTINGS
exports.updateSettings = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized: userId missing" });
    }

    const {
      showProfileToConnectionsOnly,
      hideIncomeUntilAccepted,
      restrictContactDetails,
      emailAlerts,
      smsUpdates,
      matchSuggestionFrequency
    } = req.body;

    const updatePayload = {};

    if (typeof showProfileToConnectionsOnly === "boolean")
      updatePayload.showProfileToConnectionsOnly = showProfileToConnectionsOnly;

    if (typeof hideIncomeUntilAccepted === "boolean")
      updatePayload.hideIncomeUntilAccepted = hideIncomeUntilAccepted;

    if (typeof restrictContactDetails === "boolean")
      updatePayload.restrictContactDetails = restrictContactDetails;

    if (typeof emailAlerts === "boolean")
      updatePayload.emailAlerts = emailAlerts;

    if (typeof smsUpdates === "boolean")
      updatePayload.smsUpdates = smsUpdates;

    if (typeof matchSuggestionFrequency === "string")
      updatePayload.matchSuggestionFrequency = matchSuggestionFrequency;

    // Update or create settings if not exist
    const updated = await Settings.findOneAndUpdate(
      { userId },
      { $set: updatePayload },
      { new: true, upsert: true } // upsert ensures creation if missing
    );

    res.status(200).json(updated);
  } catch (err) {
    console.error("⚠️ Update Settings Error:", err);
    res.status(500).json({ message: "Failed to update settings." });
  }
};
