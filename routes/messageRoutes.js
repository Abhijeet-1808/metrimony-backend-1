const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getMessagesWithUser,
  markMessagesAsRead,
  getUnreadCount
} = require('../controller/messageController');

const { protectUser } = require('../Middlewares/authMiddleware');

router.post('/send', protectUser, sendMessage);
router.get('/unread-count', protectUser, getUnreadCount);
router.patch('/read/:fromUserId', protectUser, markMessagesAsRead);
router.get('/:otherUserId', protectUser, getMessagesWithUser); 

module.exports = router;
