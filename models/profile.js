const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, required: true },

  // Mandatory fields (optional at creation)
  firstName: { type: String, default: '', trim: true },
  lastName: { type: String, default: '', trim: true },
  age: { type: Number, default: 0 },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], default: '' },
  dateOfBirth: { type: Date, default: null },
  profileFor: { type: String, default: '', trim: true },
  city: { type: String, default: '' },
  nativeCity: { type: String, default: '' },
  maritalStatus: {
    type: String,
    enum: ['Single', 'Never Married', 'Married', 'Divorced', 'Widowed', 'Awaiting Divorce', 'Annulled'],
    default: 'Single',
  },
  subCaste: { type: String, default: '', trim: true },
  highestQualification: { type: String, default: '' },
  occupation: { type: String, default: '' },

  // Optional fields
  country: { type: String, default: '' },
  state: { type: String, default: '' },
  height: { type: String, default: '' },
  institute: { type: String, default: '' },
  company: { type: String, default: '' },
  profilePictures: { type: [String], default: [] },
  bio: { type: String, default: '' },
  hobbies: { type: [String], default: [] },

  isProfileComplete: { type: Boolean, default: false },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Auto-update profile picture and completeness
profileSchema.pre('save', function (next) {
  this.updatedAt = Date.now();

  if (!this.profilePictures || this.profilePictures.length === 0) {
    if (this.gender === 'Male') this.profilePictures = ['/default-male.jpg'];
    else if (this.gender === 'Female') this.profilePictures = ['/default-female.jpg'];
    else this.profilePictures = ['/default-other.jpg'];
  }

  this.isProfileComplete =
    !!this.firstName &&
    !!this.lastName &&
    !!this.gender &&
    !!this.age &&
    !!this.dateOfBirth &&
    !!this.profileFor &&
    !!this.city &&
    !!this.nativeCity &&
    !!this.maritalStatus &&
    !!this.subCaste &&
    !!this.highestQualification &&
    !!this.occupation;

  next();
});

const Profile = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
module.exports = Profile;
