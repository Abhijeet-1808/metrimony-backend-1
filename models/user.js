const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// User Schema
const userSchema = new mongoose.Schema(
  {
    profileFor: {
      type: String,
      required: [true, "ProfileFor is required"],
      enum: ["Myself", "Self", "Son", "Daughter", "Brother", "Sister", "Other"],
      trim: true,
    },
    firstName: { type: String, required: [true, "First name is required"], trim: true },
    lastName: { type: String, required: [true, "Last name is required"], trim: true },
    dateOfBirth: { type: Date, required: [true, "Date of Birth is required"] },
    age: { type: Number, required: [true, "Age is required"] },
    gender: {
      type: String,
      required: [true, "Gender is required"],
      enum: ["Male", "Female", "Other"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      unique: true,
    },
    mobileNo: {
      type: String,
      required: [true, "Mobile number is required"],
      unique: true,
      sparse: true, // ignore nulls for uniqueness
      trim: true,
      validate: {
        validator: function (v) {
          return v && v.trim() !== "";
        },
        message: "Mobile number cannot be empty",
      },
    },
    password: { type: String, required: [true, "Password is required"] },

    // Profile & personal details
profile: { type: mongoose.Schema.Types.ObjectId, ref: "Profile" },
subCommunity: { type: String, default: "" },
maritalStatus: { 
  type: String, 
  enum: ["Single","Never Married","Married","Divorced","Widowed","Awaiting Divorce","Annulled"], 
  default: "Single"   // ✅ Set a valid default
},
highestQualification: { type: String, default: "" },
occupation: { type: String, default: "" },
height: { type: String, default: "" },
country: { type: String, default: "" },
state: { type: String, default: "" },
city: { type: String, default: "" },
nativeCity: { type: String, default: "" },
hobbies: { type: [String], default: [] },

    // Email verification
    emailOtp: { type: String },
    emailOtpExpires: { type: Date },
    isEmailVerified: { type: Boolean, default: false },

    // Password reset OTP
    resetOtp: { type: String },
    resetOtpExpires: { type: Date },
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate Email OTP
userSchema.methods.generateEmailVerificationToken = async function () {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.emailOtp = otp;
  this.emailOtpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min expiry
  await this.save();
  return otp;
};

// Verify Email OTP
userSchema.methods.verifyEmailOtp = async function (enteredOtp) {
  if (this.isEmailVerified) return "already_verified";
  if (!this.emailOtp || !this.emailOtpExpires) return "no_token";
  if (new Date() > this.emailOtpExpires) return "expired";
  if (enteredOtp !== this.emailOtp) return "invalid";

  this.isEmailVerified = true;
  this.emailOtp = null;
  this.emailOtpExpires = null;
  await this.save();
  return "verified";
};

// Search by name
userSchema.statics.searchByName = async function (name) {
  const regex = new RegExp(name, "i");
  return this.find({ $or: [{ firstName: regex }, { lastName: regex }] });
};

// Export User model
const User = mongoose.models.User || mongoose.model("User", userSchema);
module.exports = User;

