const jwt = require("jsonwebtoken");
const User = require("../models/user"); 

const authMiddleware = async (req, res, next) => {
  const token = req.header("Authorization")?.replace("Bearer ", "");
    console.log("Received Token:", token);

  if (!token) return res.status(401).json({ error: "No token provided" });

  try {
     const decoded = jwt.verify(token, process.env.JWT_SECRET);
     const foundUser = await User.findById(decoded.id);
     console.log("Decoded Token:", decoded);

    if (!foundUser) return res.status(404).json({ error: "User not found" });

    req.user = { id: foundUser._id };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}; 

module.exports =  authMiddleware;


