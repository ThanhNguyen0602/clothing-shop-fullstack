const { createHmac, timingSafeEqual } = require("crypto");

// Chu ky cua cong thanh toan mo phong: cong ky ket qua, he thong xac minh truoc khi cap nhat don
// (giong cach VNPay/MoMo ky tham so tra ve). Khoa rieng PAYMENT_GATEWAY_SECRET, mac dinh dung JWT_SECRET.
const secret = () => {
  const key = process.env.PAYMENT_GATEWAY_SECRET || process.env.JWT_SECRET;

  if (!key) throw new Error("Thiếu PAYMENT_GATEWAY_SECRET hoặc JWT_SECRET");

  return key;
};

const payload = ({ orderId, transactionCode, status }) =>
  `${orderId}|${transactionCode}|${status}`;

const sign = (data) => createHmac("sha256", secret()).update(payload(data)).digest("hex");

const verify = (data, signature) => {
  if (typeof signature !== "string" || !/^[0-9a-f]{64}$/.test(signature)) return false;

  return timingSafeEqual(Buffer.from(sign(data), "hex"), Buffer.from(signature, "hex"));
};

module.exports = { sign, verify };
