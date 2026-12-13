const model = require("../models/dashboardModel");
const withTransaction = require("../utils/withTransaction");

const LOW_STOCK = 5;

// Doanh thu chi tinh don COMPLETED; cac so lieu doc trong cung mot snapshot REPEATABLE READ.
const stats = (period = "day") => withTransaction(async (db) => ({
  ...await model.stats(db, LOW_STOCK),
  revenue_period: period,
  revenue_series: await model.revenueSeries(db, period)
}));

module.exports = { stats };
