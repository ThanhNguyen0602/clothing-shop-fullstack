const app = require("./app");
const pool = require("./config/database");
const tokens = require("./models/authTokenModel");
const { expireUnpaid } = require("./services/orderWorkflowService");

const PORT = process.env.PORT || 3000;
const PAYMENT_TIMEOUT = Number(process.env.PAYMENT_TIMEOUT_MINUTES) || 30;

// Don dinh ky (5 phut/lan): huy don online qua han de tra hang ve kho, xoa token da het han.
const cleanup = async () => {
  try {
    const cancelled = await expireUnpaid(PAYMENT_TIMEOUT);

    if (cancelled) console.log(`Đã tự hủy ${cancelled} đơn quá hạn thanh toán`);

    await tokens.prune();
  } catch (error) {
    console.error("Dọn dữ liệu định kỳ lỗi:", error.message);
  }
};

const startServer = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("MySQL connected successfully");

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      cleanup();
      setInterval(cleanup, 5 * 60 * 1000);
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
};

startServer();
