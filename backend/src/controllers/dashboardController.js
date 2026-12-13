const service = require("../services/dashboardService");
const { PERIODS } = require("../models/dashboardModel");
const { fail } = require("../utils/catalogHelpers");

// GET /api/management/dashboard?period=day|month|year (mac dinh day)
const stats = async (req, res) => {
  const period = req.query.period ?? "day";

  if (typeof period !== "string" || !Object.hasOwn(PERIODS, period)) {
    fail(400, "period chỉ nhận day, month hoặc year");
  }

  res.json({ success: true, data: await service.stats(period) });
};

module.exports = { stats };
