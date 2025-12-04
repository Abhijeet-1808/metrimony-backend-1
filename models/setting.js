const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  showProfileToConnectionsOnly: { type: Boolean, default: true },
  hideIncomeUntilAccepted: { type: Boolean, default: true },
  restrictContactDetails: { type: Boolean, default: true },
  emailAlerts: { type: Boolean, default: true },
  smsUpdates: { type: Boolean, default: false },
  matchSuggestionFrequency: { type: String, enum: ["daily", "weekly", "monthly"] },
}, { timestamps: true });

module.exports = mongoose.model("Settings", settingsSchema);
