const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Admin = require("../models/Admin");

const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret";

const verifyToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Unauthorized: token missing");
  }
  const token = authHeader.split(" ")[1];
  return jwt.verify(token, JWT_SECRET);
};

// Protect User routes
const protectUser = async (req, res, next) => {
  try {
    const decoded = verifyToken(req);
    const userId = decoded.id || decoded._id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const user = await User.findById(userId)
      .select("profileId firstName lastName email role")
      .lean();
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    req.user = user;
    req.role = "user";
    next();
  } catch (err) {
    console.error("protectUser error:", err.message);
    return res.status(401).json({ message: "Unauthorized" });
  }
};

// Protect Admin routes
const protectAdmin = async (req, res, next) => {
  try {
    const decoded = verifyToken(req);
    const adminId = decoded.id || decoded._id;
    if (!adminId) return res.status(401).json({ message: "Unauthorized" });

    const admin = await Admin.findById(adminId)
      .select("firstName lastName email role")
      .lean();
    if (!admin) return res.status(401).json({ message: "Unauthorized" });

    req.admin = admin;
    req.role = "admin";
    next();
  } catch (err) {
    console.error("protectAdmin error:", err.message);
    return res.status(401).json({ message: "Unauthorized" });
  }
};

// Protect either User or Admin
const protect = async (req, res, next) => {
  try {
    const decoded = verifyToken(req);
    const id = decoded.id || decoded._id;
    if (!id) throw new Error("Invalid token payload");

    const admin = await Admin.findById(id).select("firstName lastName email role").lean();
    if (admin) {
      req.admin = admin;
      req.role = "admin";
      return next();
    }

    const user = await User.findById(id).select("profileId firstName lastName email role").lean();
    if (user) {
      req.user = user;
      req.role = "user";
      return next();
    }

    return res.status(401).json({ message: "Unauthorized" });
  } catch (err) {
    console.error("protect error:", err.message);
    return res.status(401).json({ message: "Unauthorized" });
  }
};

// Role authorization middleware
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    const role = req.role?.toLowerCase()?.trim() || "unknown";
    if (!allowedRoles.includes(role)) {
      return res.status(403).json({ message: `Access denied for role: ${role}` });
    }
    next();
  };
};

module.exports = {
  protectUser,
  protectAdmin,
  protect,
  authorizeRoles,
};
