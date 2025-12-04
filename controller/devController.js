const bcrypt = require("bcryptjs");
// const User = require("../models/User");
const Profile = require("../models/profile");
const Connection = require("../models/Connection");

const sampleImage = "/uploads/sample.jpg";

const maleNames = [
  { firstName: "Abhijeet", lastName: "Padhiyar", email: "abhijeetsinhpadhiyar18@gmail.com", mobile: "749009893537" },
  { firstName: "Raviraj", lastName: "Chavda" },
  { firstName: "Jignesh", lastName: "Solanki" },
  { firstName: "Dinesh", lastName: "Zala" },
  { firstName: "Ketan", lastName: "Chudasama" },
  { firstName: "Mayur", lastName: "Raulji" },
  { firstName: "Viral", lastName: "Gohil" },
  { firstName: "Ankit", lastName: "Rathod" },
  { firstName: "Hiren", lastName: "Vaghela" },
  { firstName: "Rohit", lastName: "Vala" },
];

const femaleNames = [
  { firstName: "Palak", lastName: "Viramgama", email: "palu@yopmail.com", mobile: "8753962140" },
  { firstName: "Neha", lastName: "Chauhan" },
  { firstName: "Riya", lastName: "Jadeja" },
  { firstName: "Kajal", lastName: "Sarvaiya" },
  { firstName: "Sneha", lastName: "Dabhi" },
  { firstName: "Pooja", lastName: "Vaghela" },
  { firstName: "Divya", lastName: "Zala" },
  { firstName: "Komal", lastName: "Solanki" },
  { firstName: "Anjali", lastName: "Gohil" },
  { firstName: "Nikita", lastName: "Chudasama" },
];

const cities = ["Ahmedabad", "Surat", "Vadodara", "Rajkot"];
const qualifications = ["B.Tech", "MBA", "MCA", "B.Com"];
const occupations = ["Developer", "Teacher", "Engineer", "Designer"];
const diets = ["Vegetarian", "Jain", "Eggetarian", "Non-Veg"];
const bios = [
  "Looking for a loyal life partner.",
  "Ambitious and caring.",
  "Love traveling and music.",
  "Family-oriented with modern values.",
];

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const getDOB = (minAge = 21, maxAge = 30) => {
  const age = Math.floor(Math.random() * (maxAge - minAge + 1)) + minAge;
  const birthYear = new Date().getFullYear() - age;
  const dob = new Date(birthYear, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);
  return { dateOfBirth: dob, age };
};

const seedRajputUsers = async (req, res) => {
  try {
    const created = [];

    const processUsers = async (list, gender) => {
      for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        const email = entry.email || `${entry.firstName.toLowerCase()}${entry.lastName.toLowerCase()}@rajput.com`;
        const mobile = entry.mobile || `99988${i}${Math.floor(Math.random() * 900 + 100)}`;
        const { dateOfBirth, age } = getDOB();

        try {
          // Delete existing user/profile
          const existingUser = await User.findOne({ email });
          if (existingUser) {
            await Profile.deleteOne({ userId: existingUser._id });
            await User.deleteOne({ _id: existingUser._id });
            console.log(`♻️ Deleted old user: ${email}`);
          }

          // Create user
          const user = new User({
            firstName: entry.firstName,
            lastName: entry.lastName,
            email,
            MobileNo: mobile,
            password: await bcrypt.hash("Test@123", 10),
            profileFor: "Self",
            age,
            gender,
            dateOfBirth: dateOfBirth.toISOString().split("T")[0],
            isEmailVerified: true,
          });

          const savedUser = await user.save();
          console.log(`✅ User created: ${email}`);

        
          const profile = new Profile({
            userId: savedUser._id, 
            firstName: entry.firstName,
            lastName: entry.lastName,
            gender,
            profileFor: "Self",
            dateOfBirth,
            age,
            city: getRandom(cities),
            isProfileComplete: true,
            profilePictures: [sampleImage],
            maritalStatus: "Single",
            height: `${Math.floor(Math.random() * 2) + 5}ft ${Math.floor(Math.random() * 12)}in`,
            highestQualification: getRandom(qualifications),
            occupation: getRandom(occupations),
            companyName: `Company ${i + 1}`,
            income: `${(Math.floor(Math.random() * 6) + 3) * 100000}`,
            incomeType: "Yearly",
            diet: getRandom(diets),
            subCommunity: "Rajput",
            bio: getRandom(bios),
            showIncome: true,
          });

          const savedProfile = await profile.save();

          savedUser.profile = savedProfile._id;
          await savedUser.save();

          created.push({ email, mobile });
          console.log(`✅ Profile created for ${entry.firstName} (${gender})`);
        } catch (err) {
          console.error(`❌ Failed for ${entry.firstName} (${gender}):`, err.message);
        }
      }
    };

    await processUsers(maleNames, "Male");
    await processUsers(femaleNames, "Female");

    res.status(201).json({
      message: `✅ Seeded ${created.length} Gujarati Rajput users`,
      users: created,
    });
  } catch (err) {
    console.error("❌ Seeding Error:", err);
    res.status(500).json({ error: "Seeding failed", detail: err.message });
  }
};

const fixMissingUsers = async (req, res) => {
  try {
    const missingProfiles = await Profile.find({ userId: null });

    const created = [];

    for (const p of missingProfiles) {
      const email = `${p.firstName.toLowerCase()}${p.lastName.toLowerCase()}@patch.com`;
      const existing = await User.findOne({ email });

      let user;
      if (!existing) {
        user = await User.create({
          firstName: p.firstName,
          lastName: p.lastName,
          email,
          password: await bcrypt.hash("Test@123", 10),
          gender: p.gender,
          age: p.age,
          dateOfBirth: p.dateOfBirth,
          profileFor: "Self",
          isEmailVerified: true,
        });
        console.log(`✅ Created user for ${p.firstName}`);
      } else {
        user = existing;
        console.log(`♻️ Reusing existing user for ${p.firstName}`);
      }

      p.userId = user._id;
      await p.save();

      user.profile = p._id;
      await user.save();

      created.push({ name: p.firstName, email: user.email });
    }

    res.json({ message: "✅ Fixed missing userIds", linked: created.length, users: created });
  } catch (err) {
    console.error("❌ Patch failed:", err.message);
    res.status(500).json({ error: err.message });
  }
};


const resetDummyProfiles = async (req, res) => {
  try {
    const profileResult = await Profile.deleteMany({ isProfileComplete: true });
    const userResult = await User.deleteMany({ email: /@rajput\.com$|@test\.com$/ });
    const connectionResult = await Connection.deleteMany({});

    res.status(200).json({
      message: "🧹 Dummy profiles, users, and connections deleted",
      deletedProfiles: profileResult.deletedCount,
      deletedUsers: userResult.deletedCount,
      deletedConnections: connectionResult.deletedCount,
    });
  } catch (err) {
    console.error("❌ Reset failed:", err.message);
    res.status(500).json({ error: "Reset failed", detail: err.message });
  }
};

module.exports = {
  seedRajputUsers,
  resetDummyProfiles,
  fixMissingUsers,
};
