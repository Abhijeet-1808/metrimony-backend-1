const User = require("../models/User");

exports.getAllUsers = async (req, res) => {
  console.log(" [getAllUsers] called");

  try {
    console.log(" Admin:", req.user); 

    const users = await User.find();

    console.log(" Users fetched:", users.length);

    res.status(200).json({ users });
  } catch (err) {
    console.error(" [getAllUsers] ERROR:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(user); 
  } catch (err) {
    console.error("getUserById error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


exports.updateUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    
    user.firstName = req.body.firstName || user.firstName;
    user.lastName = req.body.lastName || user.lastName;
    user.email = req.body.email || user.email;
    user.age = req.body.age || user.age;
    user.phoneNumber = req.body.phoneNumber || user.phoneNumber;
    user.gender = req.body.gender || user.gender;

   
    if (req.body.password && req.body.password.length >= 6) {
      user.password = req.body.password; 
    }

    await user.save();

    res.status(200).json({ message: "User updated", user });
  } catch (err) {
    console.error(" [updateUserById] ERROR:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


exports.deleteUserById = async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);

    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: " User deleted successfully" });
  } catch (err) {
    console.error("[deleteUserById] ERROR:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
