const mongoose = require("mongoose");
const Connection = require("../models/Connection");
const Profile = require("../models/profile");

// Fields to populate for all responses
const userSelectFields = "profileId firstName lastName gender age city profilePictures";

// ---------------- HELPER: Ensure User Profile Exists ----------------
const ensureUserProfile = async (user) => {
  // If user has a profileId, return it
  if (user.profileId) return user.profileId.toString();

  // Upsert a profile (create if not exists)
  const profile = await Profile.findOneAndUpdate(
    { userId: user._id },
    {
      $setOnInsert: {
        firstName: "",
        lastName: "",
        gender: "Other",
        age: 0,
        dateOfBirth: new Date(),
        city: "",
        nativeCity: "",
        maritalStatus: "",
        highestQualification: "",
        occupation: "",
        subCaste: "",
        profilePictures: [],
        isProfileComplete: false,
      },
    },
    { new: true, upsert: true }
  );

  // Return the profile id
  return profile._id.toString();
};

// ---------------- SEND CONNECTION REQUEST ----------------
exports.sendConnectionRequest = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const senderProfileId = await ensureUserProfile(user);
    const { receiverId } = req.body;

    if (!receiverId || !mongoose.Types.ObjectId.isValid(receiverId))
      return res.status(400).json({ message: "Invalid receiverId" });

    if (senderProfileId === receiverId)
      return res.status(400).json({ message: "Cannot send request to yourself" });

    const receiver = await Profile.findById(receiverId).select(userSelectFields);
    if (!receiver) return res.status(404).json({ message: "Receiver not found" });

    // Prevent duplicate connections
    const existing = await Connection.findOne({
      $or: [
        { sender: senderProfileId, receiver: receiverId },
        { sender: receiverId, receiver: senderProfileId },
      ],
    });

    if (existing) {
      if (existing.status === "accepted") return res.status(400).json({ message: "Already connected" });
      await existing.deleteOne();
    }

    const connection = await Connection.create({
      sender: senderProfileId,
      receiver: receiverId,
      status: "pending",
    });

    await connection.populate([
      { path: "sender", select: userSelectFields },
      { path: "receiver", select: userSelectFields },
    ]);

    const io = req.app.get("io");
    if (io) {
      io.to(receiverId).emit("connection-request-received", { connection });
      io.to(senderProfileId).emit("connection-request-sent", { connection });
    }

    res.status(201).json({ message: "Connection request sent", connection });
  } catch (err) {
    console.error("Send Connection Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- CANCEL CONNECTION REQUEST ----------------
exports.cancelConnectionRequest = async (req, res) => {
  try {
    const senderProfileId = await ensureUserProfile(req.user);
    const { receiverId } = req.params;

    if (!receiverId || !mongoose.Types.ObjectId.isValid(receiverId))
      return res.status(400).json({ message: "Invalid receiver ID" });

    const connection = await Connection.findOneAndDelete({
      sender: senderProfileId,
      receiver: receiverId,
      status: "pending",
    });

    if (!connection) return res.status(404).json({ message: "No pending request found to cancel" });

    const io = req.app.get("io");
    if (io) io.to(receiverId).emit("connection-cancelled", { connectionId: connection._id });

    res.status(200).json({ message: "Connection request cancelled" });
  } catch (err) {
    console.error("Cancel Connection Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- ACCEPT CONNECTION REQUEST ----------------
exports.acceptConnectionRequest = async (req, res) => {
  try {
    const io = req.app.get("io");
    const userProfileId = await ensureUserProfile(req.user);
    const { connectionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(connectionId))
      return res.status(400).json({ message: "Invalid connection ID" });

    const connection = await Connection.findById(connectionId);
    if (!connection) return res.status(404).json({ message: "Connection not found" });

    if (connection.receiver.toString() !== userProfileId)
      return res.status(403).json({ message: "Not authorized to accept this request" });

    if (connection.status === "accepted") return res.status(400).json({ message: "Connection already accepted" });

    connection.status = "accepted";
    await connection.save();

    await connection.populate([
      { path: "sender", select: userSelectFields },
      { path: "receiver", select: userSelectFields },
    ]);

    if (io) {
      io.to(connection.sender._id.toString()).emit("connection-accepted", { connection });
      io.to(connection.receiver._id.toString()).emit("connection-accepted", { connection });
    }

    res.status(200).json({ message: "Connection accepted", connection });
  } catch (err) {
    console.error("Accept Connection Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- REJECT CONNECTION REQUEST ----------------
exports.rejectConnectionRequest = async (req, res) => {
  try {
    const io = req.app.get("io");
    const userProfileId = await ensureUserProfile(req.user);
    const { connectionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(connectionId))
      return res.status(400).json({ message: "Invalid connection ID" });

    const connection = await Connection.findById(connectionId);
    if (!connection) return res.status(404).json({ message: "Connection not found" });

    if (connection.receiver.toString() !== userProfileId)
      return res.status(403).json({ message: "Not authorized to reject this request" });

    connection.status = "rejected";
    await connection.save();

    await connection.populate([
      { path: "sender", select: userSelectFields },
      { path: "receiver", select: userSelectFields },
    ]);

    if (io) io.to(connection.sender._id.toString()).emit("connection-rejected", { connection });

    res.status(200).json({ message: "Connection rejected", connection });
  } catch (err) {
    console.error("Reject Connection Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- LIST USER CONNECTIONS ----------------
exports.listUserConnections = async (req, res) => {
  try {
    const userProfileId = await ensureUserProfile(req.user);

    const sentRequests = await Connection.find({ sender: userProfileId, status: "pending" })
      .populate("receiver", userSelectFields)
      .lean();

    const receivedRequests = await Connection.find({ receiver: userProfileId, status: "pending" })
      .populate("sender", userSelectFields)
      .lean();

    const acceptedConnections = await Connection.find({
      $or: [{ sender: userProfileId }, { receiver: userProfileId }],
      status: "accepted",
    })
      .populate("sender", userSelectFields)
      .populate("receiver", userSelectFields)
      .lean();

    res.status(200).json({
      sentRequests: sentRequests.filter((c) => c.receiver),
      receivedRequests: receivedRequests.filter((c) => c.sender),
      acceptedConnections: acceptedConnections.filter((c) => c.sender && c.receiver),
    });
  } catch (err) {
    console.error("List Connections Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- DELETE CONNECTION ----------------
exports.deleteConnection = async (req, res) => {
  try {
    const io = req.app.get("io");
    const userProfileId = await ensureUserProfile(req.user);
    const { connectionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(connectionId))
      return res.status(400).json({ message: "Invalid connection ID" });

    const connection = await Connection.findById(connectionId);
    if (!connection) return res.status(404).json({ message: "Connection not found" });

    if (![connection.sender.toString(), connection.receiver.toString()].includes(userProfileId))
      return res.status(403).json({ message: "Not authorized to delete this connection" });

    await connection.deleteOne();

    if (io) {
      io.to(connection.sender.toString()).emit("connection-deleted", { connectionId });
      io.to(connection.receiver.toString()).emit("connection-deleted", { connectionId });
    }

    res.status(200).json({ message: "Connection deleted successfully" });
  } catch (err) {
    console.error("Delete Connection Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- GET ALL CONNECTIONS ----------------
exports.getAllConnections = async (req, res) => {
  try {
    const userProfileId = await ensureUserProfile(req.user);

    let connections = await Connection.find({
      $or: [{ sender: userProfileId }, { receiver: userProfileId }],
    })
      .populate([{ path: "sender", select: userSelectFields }, { path: "receiver", select: userSelectFields }])
      .sort({ createdAt: -1 })
      .lean();

    connections = connections.filter((c) => c.sender && c.receiver);
    res.status(200).json({ connections });
  } catch (err) {
    console.error("Get All Connections Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- GET MATCHED USERS ----------------
exports.getMatchedUsers = async (req, res) => {
  try {
    const userProfileId = await ensureUserProfile(req.user);

    const matches = await Connection.find({
      $or: [{ sender: userProfileId }, { receiver: userProfileId }],
      status: "accepted",
    })
      .populate([{ path: "sender", select: userSelectFields }, { path: "receiver", select: userSelectFields }])
      .lean();

    res.status(200).json(matches);
  } catch (err) {
    console.error("Get Matches Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};

// ---------------- GET ALL ACCEPTED CONNECTIONS ----------------
exports.getAllAcceptedConnections = async (req, res) => {
  try {
    const userProfileId = await ensureUserProfile(req.user);

    const connections = await Connection.find({
      $or: [{ sender: userProfileId }, { receiver: userProfileId }],
      status: "accepted",
    })
      .populate([{ path: "sender", select: userSelectFields }, { path: "receiver", select: userSelectFields }])
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json(connections);
  } catch (err) {
    console.error("Get Accepted Connections Error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};
