const User = require("../models/User");
const Profile = require("../models/profile");
const bcrypt = require("bcryptjs");
const { sendEmail } = require("../services/emailService");
const generateToken = require("../utils/generateToken");

// -------------------
// Helper: Normalize email
// -------------------
const normalizeEmail = (email) => email.trim().toLowerCase();

// -------------------
// 1️⃣ Register User
// -------------------
exports.registerUser = async (req, res) => {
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
      hobbies,
      city,
      nativeCity,
      maritalStatus,
      highestQualification,
      occupation,
      subCaste, // mandatory
      bio,
      country,
      state,
      height,
      companyName,
      instituteName,
    } = req.body;

    // Required fields check
    if (!profileFor || !age || !gender || !firstName || !lastName || !dateOfBirth || !email || !mobileNo || !password || !subCaste) {
      return res.status(400).json({ message: "All required fields must be provided" });
    }
    if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });

    const normalizedEmail = normalizeEmail(email);
    const normalizedMobile = mobileNo.trim();

    // Check duplicate email/mobile
    const existingUser = await User.findOne({ $or: [{ email: normalizedEmail }, { mobileNo: normalizedMobile }] });
    if (existingUser) {
      if (existingUser.email === normalizedEmail) return res.status(400).json({ message: "Email already registered" });
      if (existingUser.mobileNo === normalizedMobile) return res.status(400).json({ message: "Mobile number already registered" });
    }

    // Create user
    const user = new User({ profileFor, age, gender, firstName, lastName, dateOfBirth, email: normalizedEmail, mobileNo: normalizedMobile, password });
    await user.save();

    // Default profile picture by gender
    const defaultProfilePic =
      gender.toLowerCase() === "male"
        ? "/matrimony-react/default-male.jpg"
        : gender.toLowerCase() === "female"
        ? "/matrimony-react/default-female.jpg"
        : "/matrimony-react/default-other.jpg";

    const hobbiesArray = Array.isArray(hobbies) ? hobbies : hobbies ? [hobbies] : [];

    // Create profile
    const profile = await Profile.create({
      userId: user._id,
      profileFor,
      firstName,
      lastName,
      age,
      gender,
      dateOfBirth,
      hobbies: hobbiesArray,
      city: city || "",
      nativeCity: nativeCity || "",
      maritalStatus: maritalStatus || "Single",
      highestQualification: highestQualification || "",
      occupation: occupation || "",
      subCaste,
      bio: bio || "",
      country: country || "",
      state: state || "",
      height: height || "",
      companyName: companyName || "",
      instituteName: instituteName || "",
      profilePictures: [defaultProfilePic],
      isProfileComplete: true,
    });

    user.profile = profile._id;

    // Generate Email OTP
    const otp = await user.generateEmailVerificationToken();
    await user.save();

    await sendEmail(
      normalizedEmail,
      "Verify Your Email",
      `<p>Hello ${firstName},</p><p>Your OTP is <b>${otp}</b>. It expires in 10 minutes.</p>`
    );

    const token = generateToken(user._id);
    res.status(201).json({ message: "User registered successfully. Please verify your email.", token, userId: user._id });
  } catch (err) {
    console.error("Registration error:", err);
    if (err.code === 11000) {
      if (err.keyPattern.email) return res.status(400).json({ message: "Email already registered" });
      if (err.keyPattern.mobileNo) return res.status(400).json({ message: "Mobile number already registered" });
    }
    res.status(500).json({ message: "Server error during registration" });
  }
};

// -------------------
// 2️⃣ Verify Email OTP
// -------------------
exports.verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: "Email and OTP are required" });

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ message: "User not found" });

    const result = await user.verifyEmailOtp(otp.trim());
    if (result === "already_verified") return res.json({ message: "Email already verified" });
    if (result === "no_token") return res.status(400).json({ message: "No OTP found. Request a new one." });
    if (result === "expired") return res.status(400).json({ message: "OTP expired. Request a new one." });
    if (result === "invalid") return res.status(400).json({ message: "Invalid OTP" });

    res.json({ message: "Email verified successfully" });
  } catch (err) {
    console.error("Verify OTP error:", err);
    res.status(500).json({ message: "Server error during verification" });
  }
};

// -------------------
// 3️⃣ Resend Email OTP
// -------------------
exports.resendEmailOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.isEmailVerified) return res.status(400).json({ message: "Email already verified" });

    const otp = await user.generateEmailVerificationToken();
    await sendEmail(normalizedEmail, "Resend OTP - Matrimony App", `<p>Your new OTP is: <b>${otp}</b></p><p>It will expire in 10 minutes.</p>`);

    res.json({ message: "New OTP sent to your email" });
  } catch (err) {
    console.error("Resend OTP Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// -------------------
// 4️⃣ Login User
// -------------------
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required" });

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail }).populate("profile");
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await user.matchPassword(password);
    if (!isMatch) return res.status(401).json({ message: "Invalid password" });
    if (!user.isEmailVerified) return res.status(403).json({ message: "Please verify your email first" });

    const token = generateToken(user._id);
    res.json({ message: "Login successful", token, user: { _id: user._id, email: user.email, name: `${user.firstName} ${user.lastName}`, profile: user.profile } });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// -------------------
// 5️⃣ Logout User
// -------------------
exports.logoutUser = (req, res) => {
  res.json({ message: "Logged out successfully. Remove token on client." });
};

// -------------------
// 6️⃣ Forgot Password
// -------------------
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ message: "User not found" });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetOtp = otp;
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    await sendEmail(normalizedEmail, "Reset Your Password", `<p>Your OTP to reset password is <b>${otp}</b>. It expires in 10 minutes.</p>`);
    res.json({ message: "OTP sent to your email" });
  } catch (err) {
    console.error("Forgot password error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// -------------------
// 7️⃣ Reset Password
// -------------------
exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) return res.status(400).json({ message: "Email, OTP, and new password are required" });

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.resetOtp || user.resetOtp !== otp || new Date() > user.resetOtpExpires)
      return res.status(400).json({ message: "Invalid or expired OTP" });

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetOtp = null;
    user.resetOtpExpires = null;
    await user.save();

    res.json({ message: "Password reset successful" });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
