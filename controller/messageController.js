const mongoose = require("mongoose");
const Message = require("../models/message");
const User = require("../models/user");

// ---------------- SEND MESSAGE ----------------
exports.sendMessage = async (req, res) => {
  const senderId = req.user?._id;
  const { receiverId, content } = req.body;

  if (!senderId) return res.status(401).json({ success: false, error: "Unauthorized" });
  if (!receiverId || !content?.trim()) {
    return res.status(400).json({ success: false, error: "Receiver and content are required" });
  }

  try {
    const newMessage = await Message.create({
      from: senderId,
      to: receiverId,
      content: content.trim(),
    });

    const io = req.app.get("io");
    if (io) {
      const payload = {
        _id: newMessage._id,
        from: senderId.toString(),
        to: receiverId.toString(),
        content: newMessage.content,
        timestamp: newMessage.createdAt,
        read: newMessage.read,
      };

      // Emit to receiver
      io.to(receiverId.toString()).emit("receive-message", payload);

      // Emit back to sender
      io.to(senderId.toString()).emit("message-sent", payload);
    }

    res.status(201).json({ success: true, data: newMessage });
  } catch (err) {
    console.error("❌ Send message error:", err);
    res.status(500).json({ success: false, error: "Failed to send message" });
  }
};

// ---------------- GET CHAT WITH USER ----------------
exports.getMessagesWithUser = async (req, res) => {
  const userId = req.user?._id;
  const otherUserId = req.params.otherUserId;

  if (!userId) return res.status(401).json({ success: false, error: "Unauthorized" });
  if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
    return res.status(400).json({ success: false, error: "Invalid user ID" });
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const skip = (page - 1) * limit;

  try {
    const messages = await Message.find({
      $or: [
        { from: userId, to: otherUserId },
        { from: otherUserId, to: userId },
      ],
    })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Message.countDocuments({
      $or: [
        { from: userId, to: otherUserId },
        { from: otherUserId, to: userId },
      ],
    });

    res.json({
      success: true,
      data: messages,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error("❌ Get messages error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch messages" });
  }
};

// ---------------- MARK MESSAGES AS READ ----------------
exports.markMessagesAsRead = async (req, res) => {
  const userId = req.user?._id;
  const fromUserId = req.params.fromUserId;

  if (!userId) return res.status(401).json({ success: false, error: "Unauthorized" });

  try {
    const result = await Message.updateMany(
      { from: fromUserId, to: userId, read: false },
      { $set: { read: true }, $currentDate: { updatedAt: true } }
    );

    // Notify sender if online
    const io = req.app.get("io");
    const senderSocketId = global.onlineUsers?.get(fromUserId.toString());
    if (io && senderSocketId) {
      io.to(senderSocketId).emit("messages-read", { by: userId.toString() });
    }

    res.json({ success: true, updated: result.modifiedCount });
  } catch (err) {
    console.error("❌ Mark read error:", err);
    res.status(500).json({ success: false, error: "Failed to mark messages as read" });
  }
};

// ---------------- UNREAD COUNTS ----------------
exports.getUnreadCount = async (req, res) => {
  const userId = req.user?._id;
  if (!userId) return res.status(401).json({ success: false, error: "Unauthorized" });

  try {
    const unreadCounts = await Message.aggregate([
      { $match: { to: userId, read: false } },
      { $group: { _id: "$from", count: { $sum: 1 } } },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: "$user" },
      { $sort: { count: -1 } },
      {
        $project: {
          senderId: "$_id",
          count: 1,
          "user.firstName": 1,
          "user.lastName": 1,
        },
      },
    ]);

    res.json({ success: true, data: unreadCounts });
  } catch (err) {
    console.error("❌ Unread count error:", err);
    res.status(500).json({ success: false, error: "Failed to get unread counts" });
  }
};

// ---------------- ADMIN GET ALL MESSAGES ----------------
exports.getAllMessages = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find()
      .populate("from", "firstName lastName email")
      .populate("to", "firstName lastName email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Message.countDocuments();

    res.status(200).json({
      success: true,
      data: messages,
      pagination: {
        total,
        page,
        pages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error("❌ Admin Get Messages Error:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
};
