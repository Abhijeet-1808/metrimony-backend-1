const Interest = require('../models/Interest');   

const getAllUserInterests = async (req, res) => {
  try {
    const interests = await Interest.find()
      .populate("sender", "firstName lastName email")
      .populate("receiver", "firstName lastName email")
      .sort({ createdAt: -1 });

    res.status(200).json(interests);
  } catch (error) {
    console.error("Admin Get Interests Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getAllUserInterests
};
