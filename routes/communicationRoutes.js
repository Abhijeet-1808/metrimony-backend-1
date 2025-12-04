const express = require('express');
const router = express.Router();

const {
  sendInterest,
  getReceivedInterests,
  getSentInterests,
  respondToInterests,
  sendMessage,
  getMessagesByUser
} = require('../controller/communicationController');

const { protectUser } = require('../Middlewares/authMiddleware');


router.post('/send-interest', protectUser, sendInterest);
router.get('/received-interest', protectUser, getReceivedInterests);
router.get('/sent-interest', protectUser, getSentInterests);
router.put('/interest/:id', protectUser, respondToInterests);

router.post('/send-message', protectUser, sendMessage);
router.get('/messages/conversation/:userId', protectUser, getMessagesByUser);

module.exports = router;