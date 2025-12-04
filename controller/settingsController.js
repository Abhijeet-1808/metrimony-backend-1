const Admin = require("../models/Admin");

exports.getAllAdminRoles = async (req, res) => {
  try {
    const admins = await Admin.find({}, "firstName lastName email role");
    res.status(200).json(admins);
  } catch (err) {
    console.error(" Error fetching admins:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateAdminRole = async (req, res) => {
  const { adminId, role } = req.body;
  try {
    const updated = await Admin.findByIdAndUpdate(
      adminId,
      { role },
      { new: true }
    );
    res.status(200).json({ message: "Role updated", admin: updated });
  } catch (err) {
    console.error("Error updating role:", err);
    res.status(500).json({ message: "Server error" });
  }
};


exports.toggleMaintenanceMode = async (req, res) => {
  const { enabled } = req.body;
  try {
    let settings = await AppSettings.findOne();
    if (!settings) settings = new AppSettings();

    settings.maintenanceMode = enabled;
    await settings.save();

    res.status(200).json({ message: "Maintenance mode updated", settings });
  } catch (err) {
    console.error("Maintenance mode update error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


exports.getAppSettings = async (req, res) => {
  try {
    let settings = await AppSettings.findOne();
    if (!settings) settings = await AppSettings.create({});
    res.status(200).json(settings);
  } catch (err) {
    console.error("Fetch settings error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
