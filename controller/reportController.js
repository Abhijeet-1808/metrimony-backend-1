const Report = require("../models/Report");

exports.createReport = async (req, res) => {
  try {
    const reporterId = req.user._id;
    const { reportedUserId, reason } = req.body;

    if (!reportedUserId || !reason) {
      return res.status(400).json({ message: "Reported user and reason are required." });
    }

    const newReport = new Report({
      reporter: reporterId,
      reportedUser: reportedUserId,
      reason,
      status: "pending",
    });

    await newReport.save();
    res.status(201).json({ message: "Report submitted successfully", report: newReport });
  } catch (error) {
    console.error("Error creating report:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("reporter", "firstName lastName email")
      .populate("reportedUser", "firstName lastName email")
      .sort({ createdAt: -1 });

    res.status(200).json(reports);
  } catch (err) {
    console.error("Error fetching reports:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateReportStatus = async (req, res) => {
  try {
    const { reportId } = req.params;
    const { status } = req.body;

    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    report.status = status;
    await report.save();

    res.status(200).json({ message: "Report status updated", report });
  } catch (error) {
    console.error("Update Report Status Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};
