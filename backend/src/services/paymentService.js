const { randomUUID } = require("crypto");
const orders = require("../models/orderWorkflowModel");
const payments = require("../models/paymentModel");
const withTransaction = require("../utils/withTransaction");
const { fail } = require("../utils/catalogHelpers");
const signature = require("../utils/paymentSignature");

const mockEnabled = () => {
  if (process.env.NODE_ENV === "production" ||
      process.env.ENABLE_MOCK_PAYMENT !== "true") {
    fail(403, "Thanh toán mô phỏng đang tắt");
  }
};

const ownOrder = async (db, id, userId) => {
  const order = await orders.lock(db, id);

  if (!order || order.user_id !== userId) fail(404, "Không tìm thấy đơn của bạn");

  return order;
};

// Buoi 16: anh chup don va cac giao dich; khong tra dia chi, so dien thoai, ghi chu noi bo.
const snapshot = async (db, order) => ({
  order_id: order.id, payment_method: order.payment_method,
  order_status: order.order_status, payment_status: order.payment_status,
  total_amount: order.total_amount,
  attempts: await payments.attempts(db, order.id)
});

const list = (id, userId) => withTransaction(async (db) => {
  const order = await ownOrder(db, id, userId);

  return snapshot(db, order);
});

const management = (id) => withTransaction(async (db) => {
  const order = await orders.lock(db, id);

  if (!order) fail(404, "Không tìm thấy đơn hàng");

  return snapshot(db, order);
});

const create = (id, userId) => withTransaction(async (db) => {
  mockEnabled();

  const order = await ownOrder(db, id, userId);

  if (order.payment_method !== "SIMULATED" ||
      order.order_status !== "PENDING_PAYMENT" ||
      !["UNPAID", "FAILED"].includes(order.payment_status)) {
    fail(409, "Đơn không thể tạo phiên thanh toán mô phỏng");
  }

  const existing = await payments.pending(db, id);

  if (existing) return existing;

  return payments.insert(db, order, `SIM-${randomUUID()}`, "PENDING");
});

const simulate = (id, code, status, actorId) => withTransaction(async (db) => {
  mockEnabled();

  const order = await orders.lock(db, id);

  if (!order) fail(404, "Không tìm thấy đơn hàng");

  const attempt = await payments.lock(db, id, code);

  if (!attempt) fail(404, "Không tìm thấy giao dịch của đơn");

  if (order.payment_method !== "SIMULATED" ||
      attempt.amount !== order.total_amount ||
      attempt.payment_method_id !== order.payment_method_id) {
    fail(409, "Thông tin giao dịch không khớp đơn");
  }

  if (attempt.status === status) return { id: attempt.id, status };

  if (attempt.status !== "PENDING" || order.order_status !== "PENDING_PAYMENT") {
    fail(409, "Giao dịch đã kết thúc hoặc đơn không còn chờ thanh toán");
  }

  await payments.result(db, attempt.id, status);
  await payments.orderPayment(db, id, status === "SUCCESS" ? "PAID" : "FAILED");

  if (status === "SUCCESS") {
    await orders.change(db, id, "PENDING_CONFIRMATION");
    await orders.history(db, order, "PENDING_CONFIRMATION", actorId,
      "Thanh toán mô phỏng thành công");
  }

  return { id: attempt.id, status };
});

// Cong thanh toan mo phong phia khach: khach bam Thanh toan/Huy tren trang cong,
// cong tra ve ket qua kem chu ky (chua doi trang thai don o buoc nay).
const gateway = (id, userId, code, status) => withTransaction(async (db) => {
  mockEnabled();

  const order = await ownOrder(db, id, userId);
  const attempt = await payments.lock(db, id, code);

  if (!attempt || order.payment_method !== "SIMULATED") fail(404, "Không tìm thấy giao dịch của đơn");

  if (attempt.status !== "PENDING" || order.order_status !== "PENDING_PAYMENT") {
    fail(409, "Giao dịch đã kết thúc hoặc đơn không còn chờ thanh toán");
  }

  const result = { orderId: id, transactionCode: code, status };

  return { order_id: id, transaction_code: code, status, amount: attempt.amount,
    signature: signature.sign(result) };
});

// Callback: he thong xac minh chu ky cua cong roi moi cap nhat thanh toan va trang thai don.
const callback = async (userId, data) => {
  mockEnabled();

  if (!signature.verify({ orderId: data.order_id, transactionCode: data.transaction_code,
    status: data.status }, data.signature)) {
    fail(400, "Chữ ký cổng thanh toán không hợp lệ");
  }

  await withTransaction((db) => ownOrder(db, data.order_id, userId));

  const result = await simulate(data.order_id, data.transaction_code, data.status, userId);

  return { ...result, order_id: data.order_id, transaction_code: data.transaction_code };
};

const collectCod = (id) => withTransaction(async (db) => {
  const order = await orders.lock(db, id);

  if (!order) fail(404, "Không tìm thấy đơn hàng");

  if (order.payment_method !== "COD") fail(409, "Đây không phải đơn COD");

  if (order.payment_status === "PAID") return { id, payment_status: "PAID" };

  if (order.order_status !== "DELIVERED" || order.payment_status !== "UNPAID") {
    fail(409, "Chỉ ghi nhận COD khi đã giao hàng và chưa thu tiền");
  }

  await payments.insert(db, order, `COD-${id}`, "SUCCESS");
  await payments.orderPayment(db, id, "PAID");

  return { id, payment_status: "PAID" };
});

module.exports = { list, management, create, simulate, gateway, callback, collectCod };
