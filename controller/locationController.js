const csc = require("country-state-city");
const User = require("../models/User");

// ✅ Get all countries
exports.getCountries = (req, res) => {
  try {
    const countries = csc.Country.getAllCountries().map((c) => ({
      name: c.name,
      isoCode: c.isoCode,
    }));

    // Sort alphabetically
    countries.sort((a, b) => a.name.localeCompare(b.name));

    res.status(200).json({ success: true, countries });
  } catch (err) {
    console.error("Get Countries Error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Get states by country ISO code
exports.getStates = (req, res) => {
  try {
    const { countryCode } = req.params;

    if (!countryCode) {
      return res
        .status(400)
        .json({ success: false, message: "Country code is required" });
    }

    const states = csc.State.getStatesOfCountry(countryCode.toUpperCase()).map((s) => ({
      name: s.name,
      isoCode: s.isoCode,
    }));

    states.sort((a, b) => a.name.localeCompare(b.name));

    res.status(200).json({ success: true, states });
  } catch (err) {
    console.error("Get States Error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Get cities by country and state ISO codes
exports.getCities = (req, res) => {
  try {
    const { countryCode, stateCode } = req.params;

    if (!countryCode || !stateCode) {
      return res.status(400).json({
        success: false,
        message: "Country and state codes are required",
      });
    }

    const cities = csc.City.getCitiesOfState(
      countryCode.toUpperCase(),
      stateCode.toUpperCase()
    ).map((c) => c.name);

    cities.sort((a, b) => a.localeCompare(b));

    res.status(200).json({ success: true, cities });
  } catch (err) {
    console.error("Get Cities Error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ✅ Save user profile with location
exports.saveUserProfile = async (req, res) => {
  try {
    const { name, email, country, state, city } = req.body;

    if (!name || !email || !country || !state || !city) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    let user = await User.findOne({ email });

    if (user) {
      // Update existing user
      user.name = name;
      user.country = country;
      user.state = state;
      user.city = city;
      await user.save();
    } else {
      // Create new user
      user = new User({ name, email, country, state, city });
      await user.save();
    }

    res.status(201).json({
      success: true,
      message: "User profile saved successfully",
      user,
    });
  } catch (err) {
    console.error("Save User Error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
