const { rateLimit } = require("express-rate-limit");

const limited = (message) => (req, res) => {
  res.status(429).json({ success: false, message });
};

// Chong do mat khau: toi da 10 lan dang nhap sai / 15 phut cho moi IP (lan dung khong tinh).
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: limited("Bạn đăng nhập sai quá nhiều lần, vui lòng thử lại sau 15 phút")
});

// Dang ky, quen mat khau, dat lai mat khau: 20 yeu cau / 15 phut cho moi IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: limited("Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút")
});

// Gioi han chung cho toan bo API: 600 yeu cau / phut cho moi IP.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: limited("Quá nhiều yêu cầu, vui lòng thử lại sau")
});

module.exports = { loginLimiter, authLimiter, apiLimiter };
