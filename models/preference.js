const mongoose = require("mongoose");

const preferenceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true,
  },

  gender: String,         // Target gender (Male/Female/Other)
  age: Number,            // ✅ Single preferred age (no min/max)
  city: String,           // Preferred city
  nativeCity: String,     // Preferred native city
  maritalStatus: String,  // Preferred marital status
  qualification: String,  // Preferred education/qualification
  occupation: String,     // Preferred occupation
  hobbies: {
    type: [String],
    default: [],
  },
});

module.exports = mongoose.model("Preference", preferenceSchema);
