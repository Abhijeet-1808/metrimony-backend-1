const Admin = require("../models/Admin");
const User = require("../models/User");
const Profile = require("../models/profile");
const Connection = require("../models/Connection");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


const generateToken = (adminId) => {
  return jwt.sign({ id: adminId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
};


exports.registerAdmin = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const adminExists = await Admin.findOne({ email });
    if (adminExists) {
      return res.status(400).json({ message: "Admin already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newAdmin = new Admin({
      username,
      email,
      password: hashedPassword,
      role: "admin",
    });

    await newAdmin.save();

    res.status(201).json({
      message: "Admin registered successfully",
      admin: {
        id: newAdmin._id,
        username: newAdmin.username,
        email: newAdmin.email,
        role: newAdmin.role,
      },
    });
  } catch (error) {
    console.error("Register Admin Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};


exports.loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = generateToken(admin._id);

    res.status(200).json({
      message: "Login successful",
      token,
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Login Admin Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.logoutAdmin = (req, res) => {
  res.status(200).json({ message: "Logout successful" });
};


exports.getAllAdmins = async (req, res) => {
  try {
    const admins = await Admin.find().select("-password");
    res.status(200).json(admins);
  } catch (error) {
    console.error("Get Admins Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};


exports.getAdminById = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id).select("-password");
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }
    res.status(200).json(admin);
  } catch (error) {
    console.error("Get Admin Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateAdmin = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    admin.username = req.body.username || admin.username;
    admin.email = req.body.email || admin.email;

    if (req.body.password) {
      admin.password = await bcrypt.hash(req.body.password, 10);
    }

    await admin.save();

    res.status(200).json({ message: "Admin updated successfully" });
  } catch (error) {
    console.error("Update Admin Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.deleteAdmin = async (req, res) => {
  try {
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    await admin.deleteOne();
    res.status(200).json({ message: "Admin deleted successfully" });
  } catch (error) {
    console.error("Delete Admin Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};


exports.getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 8;
    const skip = (page - 1) * limit;

    const users = await User.find().skip(skip).limit(limit);
    const totalUsers = await User.countDocuments();
    const totalPages = Math.ceil(totalUsers / limit);

    res.json({
      users,
      currentPage: page,
      totalPages,
    });
  } catch (error) {
    console.error("Fetch Users Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};


exports.getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalAdmins = await Admin.countDocuments();
    const totalConnections = await Connection.countDocuments();
    const activeConnections = await Connection.countDocuments({ status: "accepted" });  
    const pendingVerifications = await User.countDocuments({ isMobileVerified: false });

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const newRegistrations = await User.countDocuments({
      createdAt: { $gte: oneWeekAgo },
    });

    return res.json({
      totalUsers,
      totalAdmins,
      totalConnections,
      activeConnections,        
      pendingVerifications,
      newRegistrations,
    });

  } catch (error) {
    console.error("Dashboard Stats Error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};


const calculateCompleteness = (profile) => {
  const fields = [
    profile.city,
    profile.livesWithFamily,
    profile.maritalStatus,
    profile.diet,
    profile.height,
    profile.subCommunity,
    profile.highestQualification,
    profile.instituteName,
    profile.worksWith,
    profile.occupation,
    profile.companyName,
    profile.incomeType,
    profile.income,
  ];

  const filled = fields.filter(f => f !== undefined && f !== null && f !== "").length;
  const total = fields.length;

  return Math.round((filled / total) * 100);
};

exports.getTopProfiles = async (req, res) => {
  try {
    const profiles = await Profile.find().populate("userId");

    const profilesWithScore = profiles.map((p) => ({
      userId: p.userId?._id,
      name: `${p.userId?.firstName || "N/A"} ${p.userId?.lastName || ""}`,
      completeness: calculateCompleteness(p),
    }));

    const sorted = profilesWithScore
      .filter((p) => p.completeness > 0)
      .sort((a, b) => b.completeness - a.completeness)
      .slice(0, 5);

    res.json(sorted);
  } catch (err) {
    res.status(500).json({ message: "Error fetching top profiles", error: err });
  }
};


exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ message: "Missing search query" });

    const regex = new RegExp(q, "i");
    const users = await User.find({
      $or: [
        { firstName: regex },
        { lastName: regex },
        { email: regex },
        { MobileNo: regex },
      ],
    });

    res.json(users);
  } catch (err) {
    console.error("❌ Search error:", err);
    res.status(500).json({ message: "Search failed" });
  }
};

exports.getAdminNotifications = async (req, res) => {
  try {
    
    const notifications = [
      { message: "New user registered" },
      { message: "5 users reported profiles" },
      { message: "New subscription payment" },
    ];
    res.json(notifications);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ message: "Server error" });
  }
};


exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user);
  } catch (error) {
    console.error("Get User By ID Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateUserById = async (req, res) => {
  try {
    const userId = req.params.id;
    const updatedUser = await User.findByIdAndUpdate(userId, req.body, {
      new: true,
      runValidators: true,
    });

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update User Error:", error);
    res.status(500).json({ message: "Failed to update user" });
  }
};
