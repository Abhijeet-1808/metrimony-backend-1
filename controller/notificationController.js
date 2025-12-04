
exports.getAdminNotifications = async (req, res) => {
  try {
    const notifications = [
      { message: "🔔 New user registered" },
      { message: "🚨 5 users reported profiles" },
      { message: "💰 New subscription payment" },
    ];
    res.json(notifications);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ message: "Server error" });
  }
};
