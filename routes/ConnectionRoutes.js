const express = require("express");
const router = express.Router();
const {
  sendConnectionRequest,
  cancelConnectionRequest,
  acceptConnectionRequest,
  rejectConnectionRequest,
  listUserConnections,
  getAllConnections,
  getMatchedUsers,
  deleteConnection,
  getAllAcceptedConnections,
} = require("../controller/ConnectionController");

const { protectUser } = require("../Middlewares/authMiddleware");

// ✅ Send new connection request
router.post("/send", protectUser, sendConnectionRequest);

// ✅ Cancel connection request
router.delete("/cancel/:receiverId", protectUser, cancelConnectionRequest);

// ✅ Accept request
router.post("/accept/:connectionId", protectUser, acceptConnectionRequest);

// ✅ Reject request
router.post("/reject/:connectionId", protectUser, rejectConnectionRequest);

// ✅ List current user’s connections (pending + accepted)
// **Frontend can call this as `/connections/list`**
router.get("/list", protectUser, listUserConnections);

// ✅ Get all connections (admin)
router.get("/all", protectUser, getAllConnections);

// ✅ Get matched users
router.get("/matches", protectUser, getMatchedUsers);

// ✅ Delete connection
router.delete("/:connectionId", protectUser, deleteConnection);

// ✅ Get all accepted connections
router.get("/accepted", protectUser, getAllAcceptedConnections);

module.exports = router;
