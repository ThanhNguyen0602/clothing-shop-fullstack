// Thanh toan mo phong chi chay o may phat trien va khi .env bat ENABLE_MOCK_PAYMENT=true.
// Dung chung cho dat hang, trang checkout va cong thanh toan de ba noi luon quyet dinh giong nhau.
const mockPaymentEnabled = () => process.env.NODE_ENV !== "production" &&
  process.env.ENABLE_MOCK_PAYMENT === "true";

module.exports = { mockPaymentEnabled };
