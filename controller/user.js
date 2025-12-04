const User = require("../models/User");
const Profile = require("../models/profile");
const Preference = require("../models/preference");
const Connection = require("../models/Connection");
const Message = require("../models/message");
const generateToken = require("../utils/generateToken");
const { sendEmail } = require("../services/emailService");
const { redisClient } = require("../services/redisServer");

// Helper: Find user by email and firstName (case-insensitive)
const findUserByEmailAndName = async (email, firstName) => {
  return await User.findOne({
    email: email.toLowerCase(),
    firstName: { $regex: `^${firstName}$`, $options: "i" },
  });
};

// -------------------
// 1️⃣ Register User
// -------------------
const createUserProfile = async (req, res) => {
  try {
    const {
      profileFor,
      age,
      gender,
      firstName,
      lastName,
      dateOfBirth,
      email,
      mobileNo,
      password,
      hobbies = [],
    } = req.body;

    // Required field validation
    if (!profileFor || !age || !gender || !firstName || !lastName || !dateOfBirth || !email || !mobileNo || !password || mobileNo.trim() === "") {
      return res.status(400).json({ error: "All required fields must be filled" });
    }
    if (password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedMobile = mobileNo.trim();

    // Check for duplicates
    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { mobileNo: normalizedMobile }],
    });
    if (existingUser) {
      if (existingUser.email === normalizedEmail) return res.status(400).json({ error: "Email already exists" });
      if (existingUser.mobileNo === normalizedMobile) return res.status(400).json({ error: "Mobile number already exists" });
    }

    // Create User
    const user = new User({
      profileFor,
      age,
      gender,
      firstName,
      lastName,
      dateOfBirth,
      email: normalizedEmail,
      mobileNo: normalizedMobile,
      password,
      hobbies,
    });

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.emailOtp = otp;
    user.emailOtpExpires = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();

    // Send OTP Email
    await sendEmail(
      normalizedEmail,
      "Verify Your Email",
      `Your OTP is: ${otp}`,
      `<p>Hello ${firstName},</p><p>Your OTP is <b>${otp}</b>. It expires in 5 minutes.</p>`
    );

    // Create Profile
    const profile = new Profile({
      userId: user._id,
      profileFor,
      firstName,
      lastName,
      age,
      gender,
      dateOfBirth,
      hobbies,
    });

    // Auto-assign gender-based default picture
    if (!profile.profilePictures || profile.profilePictures.length === 0) {
      if (gender === "Male") profile.profilePictures = ["/matrimony-react/default-male.jpg"];
      else if (gender === "Female") profile.profilePictures = ["/matrimony-react/default-female.jpg"];
      else profile.profilePictures = ["/matrimony-react/default-other.jpg"];
    }

    await profile.save();
    user.profile = profile._id;
    await user.save();

    // Create default preferences
    const autoPref = {
      userId: user._id,
      gender: gender.toLowerCase() === "male" ? "Female" : "Male",
      ageRange: { min: age - 2, max: age + 2 },
      city: profile.city || "",
      maritalStatus: profile.maritalStatus || "",
      qualification: profile.highestQualification || "",
      occupation: profile.occupation || "",
      hobbies,
    };
    await Preference.create(autoPref);

    const token = generateToken(user._id);

    res.status(201).json({
      message: "User registered successfully. Please verify your email.",
      user,
      token,
    });
  } catch (err) {
    console.error("Registration Error:", err);
    if (err.code === 11000) {
      if (err.keyPattern.email) return res.status(400).json({ error: "Email already exists" });
      if (err.keyPattern.mobileNo) return res.status(400).json({ error: "Mobile number already exists" });
    }
    res.status(500).json({ error: "Server error during registration" });
  }
};

// -------------------
// 2️⃣ Verify Email OTP
// -------------------
const verifyEmailOtp = async (req, res) => {
  try {
    const { email, firstName, otp } = req.body;
    if (!email || !firstName || !otp) return res.status(400).json({ message: "Email, First Name and OTP are required" });

    const user = await findUserByEmailAndName(email, firstName);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.isEmailVerified) return res.status(400).json({ message: "Email already verified" });

    if (!user.emailOtp || !user.emailOtpExpires) return res.status(400).json({ message: "No OTP found. Please request a new one." });
    if (new Date() > user.emailOtpExpires) return res.status(400).json({ message: "OTP expired" });
    if (user.emailOtp !== otp) return res.status(400).json({ message: "Invalid OTP" });

    user.isEmailVerified = true;
    user.emailOtp = null;
    user.emailOtpExpires = null;
    await user.save();

    res.json({ message: "Email verified successfully" });
  } catch (err) {
    console.error("Verify Email OTP Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// -------------------
// 3️⃣ Resend Email OTP
// -------------------
const resendEmailOtp = async (req, res) => {
  try {
    const { email, firstName } = req.body;
    if (!email || !firstName) return res.status(400).json({ message: "Email and First Name are required" });

    const user = await findUserByEmailAndName(email, firstName);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.isEmailVerified) return res.status(400).json({ message: "Email already verified" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.emailOtp = otp;
    user.emailOtpExpires = new Date(Date.now() + 5 * 60 * 1000);
    await user.save();

    await sendEmail(
      email,
      "Resend OTP - Matrimony App",
      `Your new OTP is: ${otp}`,
      `<p>Hello ${user.firstName},</p><p>Your new OTP is: <b>${otp}</b>. It expires in 5 minutes.</p>`
    );

    res.json({ message: "New OTP sent to your email" });
  } catch (err) {
    console.error("Resend OTP Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// -------------------
// 4️⃣ Get Own Profile
// -------------------
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("profile");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.status(200).json(user);
  } catch (err) {
    console.error("Get User Profile Error:", err);
    res.status(500).json({ error: "Server error" });
  }
};

// -------------------
// 5️⃣ Update Profile
// -------------------
const updateUserProfile = async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id });
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    Object.keys(req.body).forEach((key) => {
      if (req.body[key] !== undefined && req.body[key] !== "") {
        profile[key] = req.body[key];
      }
    });

    // Auto-assign default picture if missing
    if (!profile.profilePictures || profile.profilePictures.length === 0) {
      if (profile.gender === "Male") profile.profilePictures = ["/matrimony-react/default-male.jpg"];
      else if (profile.gender === "Female") profile.profilePictures = ["/matrimony-react/default-female.jpg"];
      else profile.profilePictures = ["/matrimony-react/default-other.jpg"];
    }

    // Check completeness
    const requiredFields = [
      "firstName",
      "lastName",
      "age",
      "gender",
      "city",
      "maritalStatus",
      "highestQualification",
      "occupation",
      "subCaste",
    ];
    profile.isProfileComplete = requiredFields.every((f) => profile[f] && profile[f] !== "");

    await profile.save();

    // Update top-level user fields if any
    const updatedUser = await User.findByIdAndUpdate(req.user._id, req.body, { new: true, runValidators: true });

    res.json({
      message: "✅ Profile updated successfully",
      isProfileComplete: profile.isProfileComplete,
      user: updatedUser,
      profile,
    });
  } catch (err) {
    console.error("Update User Error:", err);
    res.status(400).json({ error: "Failed to update user profile" });
  }
};

// -------------------
// 6️⃣ Get All Users
// -------------------
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}, "firstName lastName email age mobileNo gender hobbies");
    res.status(200).json(users);
  } catch (err) {
    console.error("Get All Users Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// -------------------
// 7️⃣ Search Users
// -------------------
const searchUsers = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return res.status(400).json({ message: "Name query is required" });

    const cacheKey = `search:${name.toLowerCase()}`;
    const cached = await redisClient.get(cacheKey);
    if (cached) return res.status(200).json(JSON.parse(cached));

    const users = await User.find({
      $or: [
        { firstName: { $regex: name, $options: "i" } },
        { lastName: { $regex: name, $options: "i" } },
      ],
    }, "firstName lastName email age mobileNo gender hobbies");

    await redisClient.set(cacheKey, JSON.stringify(users), "EX", 3600);

    res.status(200).json(users);
  } catch (err) {
    console.error("Search Users Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// -------------------
// 8️⃣ User Dashboard
// -------------------
const getUserDashboard = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select("firstName lastName gender email hobbies");
    if (!user) return res.status(404).json({ message: "User not found" });

    const profile = await Profile.findOne({ userId });
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    const sentConnections = await Connection.countDocuments({ sender: userId });
    const receivedConnections = await Connection.countDocuments({ receiver: userId, status: "pending" });
    const matches = await Connection.countDocuments({ status: "accepted", $or: [{ sender: userId }, { receiver: userId }] });
    const unreadMessages = await Message.countDocuments({ receiver: userId, read: false });

    res.json({
      user: {
        firstName: user.firstName,
        lastName: user.lastName,
        gender: user.gender,
        age: profile.age,
        dateOfBirth: profile.dateOfBirth,
        city: profile.city,
        nativeCity: profile.nativeCity,
        maritalStatus: profile.maritalStatus,
        highestQualification: profile.highestQualification,
        occupation: profile.occupation,
        bio: profile.bio,
        hobbies: user.hobbies,
        profilePictures: profile.profilePictures,
        subCaste: profile.subCaste,
      },
      sentConnections,
      receivedConnections,
      matches,
      unreadMessages,
    });
  } catch (err) {
    console.error("Dashboard API Error:", err);
    res.status(500).json({ message: "Failed to load dashboard." });
  }
};

module.exports = {
  createUserProfile,
  verifyEmailOtp,
  resendEmailOtp,
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  searchUsers,
  getUserDashboard,
};
