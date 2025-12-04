const mongoose = require("mongoose");

const connectionSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Profile", // changed from User to Profile
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Profile", // changed from User to Profile
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
      lowercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

const Connection =
  mongoose.models.Connection || mongoose.model("Connection", connectionSchema);

module.exports = Connection;