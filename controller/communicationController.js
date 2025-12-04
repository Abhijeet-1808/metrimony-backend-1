const Message = require('../models/message');
const User = require('../models/User');                                                               

const sendInterest = async (req, res) => {
  const senderId = req.user._id;
  const { receiverId } = req.body;

  if (!receiverId) {
    return res.status(400).json({ message: "Receiver ID is required" });
  }

  if (senderId.toString() === receiverId.toString()) {
    return res.status(400).json({ message: "You cannot send interest to yourself" });
  }

  try {
  
    let existingInterest = await Interest.findOne({
      sender: senderId,
      receiver: receiverId,
    });

    if (existingInterest) {
    
      existingInterest.status = 'pending';
      await existingInterest.save();

      return res.status(200).json({
        message: "Interest re-sent successfully",
        interest: existingInterest,
      });
    }

    const newInterest = await Interest.create({
      sender: senderId,
      receiver: receiverId,
      status: 'pending',
    });

    return res.status(201).json({
      message: "Interest sent successfully",
      interest: newInterest,
    });

  } catch (error) {
    console.error("❌ sendInterest error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

const getReceivedInterests = async (req, res) => {
  try {
    console.log("🧪 req.user =", req.user); 
    const interests = await interests.find({ receiver: req.user._id })
      .populate('sender', 'firstName lastName email');

    res.status(200).json(interests);
  } catch (error) {
    console.error('Get Received Interests Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


const getSentInterests = async (req, res) => {
  try {
    const interests = await interests.find({ sender: req.user._id })
      .populate('receiver', 'firstName lastName email');

    res.status(200).json(interests);
  } catch (error) {
    console.error('Get Sent Interests Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const respondToInterests = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const interest = await interest.findById(id);

    if (!interest) {
      return res.status(404).json({ message: 'Interest not found' });
    }

    if (interest.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    interest.status = status;
    await interest.save();

    res.status(200).json(interest);
  } catch (error) {
    console.error('Respond to Interest Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { receiverId, content } = req.body;

    const message = new Message({
      sender: req.user._id,
      receiver: receiverId,
      content,
    });

    await message.save();
    res.status(201).json(message);
  } catch (error) {
    console.error('Send Message Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


const getMessagesByUser = async (req, res) => {
  try {
    const otherUserId = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: otherUserId },
        { sender: otherUserId, receiver: req.user._id },
      ],
    }).sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.error('Get Messages Error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};


module.exports = {
  sendInterest,
  getReceivedInterests,
  getSentInterests,
  respondToInterests,
  sendMessage,
  getMessagesByUser
};
