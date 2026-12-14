const model = require("../models/orderWorkflowModel");
const payments = require("../models/paymentModel");
const pool = require("../config/database");
const withTransaction = require("../utils/withTransaction");
const { fail } = require("../utils/catalogHelpers");

// Buoc tiep theo hop le cua Manager. Mang = co nhieu lua chon.
const nextStatus = {
  PENDING_CONFIRMATION: ["CONFIRMED"], CONFIRMED: ["PROCESSING"],
  PROCESSING: ["SHIPPING"], SHIPPING: ["DELIVERED", "DELIVERY_FAILED"],
  DELIVERED: ["COMPLETED"], DELIVERY_FAILED: ["SHIPPING"]
};

// Customer tu huy ngay khi don chua duoc cua hang xac nhan va chua thanh toan.
const SELF_CANCEL = ["PENDING_PAYMENT", "PENDING_CONFIRMATION"];
// Don da xac nhan / dang chuan bi (hoac da thanh toan): Customer gui yeu cau, Manager duyet.
const REQUEST_CANCEL = ["PENDING_CONFIRMATION", "CONFIRMED", "PROCESSING"];
// Cua hang duoc huy truc tiep o cac trang thai nay.
const STAFF_CANCEL = ["PENDING_PAYMENT", "PENDING_CONFIRMATION", "CONFIRMED", "PROCESSING",
  "DELIVERY_FAILED"];

const list = (page, limit, filters = {}) => withTransaction((db) =>
  model.list(db, page, limit, filters));

const detail = (id) => withTransaction(async (db) => {
  const order = await model.detail(db, id);

  if (!order) fail(404, "Không tìm thấy đơn hàng");

  return order;
});

const locked = async (db, id, actor) => {
  const order = await model.lock(db, id);

  if (!order || (actor && actor.role === "CUSTOMER" && order.user_id !== actor.id)) {
    fail(404, "Không tìm thấy đơn hàng");
  }

  return order;
};

const restock = async (db, id) => {
  for (const item of await model.items(db, id)) {
    await model.restore(db, item.product_id, item.quantity, item.variant_id);
  }
};

// Huy don + tra hang ve kho; don da thanh toan online thi ghi nhan hoan tien.
const doCancel = async (db, order, actorId, reason) => {
  await model.cancelAttempts(db, order.id);
  await restock(db, order.id);
  await model.change(db, order.id, "CANCELLED", reason);

  if (order.payment_status === "PAID") await payments.orderPayment(db, order.id, "REFUNDED");

  await model.history(db, order, "CANCELLED", actorId, reason);
};

const change = (id, status, actorId) => withTransaction(async (db) => {
  const order = await locked(db, id);

  if (order.order_status === status) return { id, order_status: status };

  if (order.order_status === "PENDING_PAYMENT") {
    fail(409, "Đơn đang chờ khách thanh toán online, chưa thể xác nhận");
  }

  if (order.cancel_request_status === "PENDING") {
    fail(409, "Đơn đang có yêu cầu hủy, hãy duyệt hoặc từ chối trước");
  }

  if (!nextStatus[order.order_status]?.includes(status)) {
    fail(409, "Không được bỏ bước hoặc lùi trạng thái đơn");
  }

  // Don COD: giao hang thanh cong = da thu tien, ghi nhan thanh toan cung transaction.
  const collectCod = order.payment_method === "COD" && status === "DELIVERED" &&
    order.payment_status === "UNPAID";

  if (!collectCod && (order.payment_method !== "COD" || status === "COMPLETED") &&
      order.payment_status !== "PAID") fail(409, "Đơn chưa thanh toán");

  if (collectCod) {
    await payments.insert(db, order, `COD-${id}`, "SUCCESS");
    await payments.orderPayment(db, id, "PAID");
  }

  await model.change(db, id, status);
  await model.history(db, order, status, actorId,
    status === "DELIVERY_FAILED" ? "Giao hàng không thành công" : "Manager cập nhật đơn");

  return { id, order_status: status };
});

// Customer: huy ngay neu duoc, neu khong thi tao yeu cau huy cho Manager duyet.
// Manager/Admin: huy truc tiep.
const cancel = (id, actor, reason) => withTransaction(async (db) => {
  const order = await locked(db, id, actor);

  if (order.order_status === "CANCELLED") return { id, order_status: "CANCELLED" };

  if (actor.role !== "CUSTOMER") {
    if (!STAFF_CANCEL.includes(order.order_status)) {
      fail(409, "Đơn đã giao cho vận chuyển hoặc đã hoàn tất, không thể hủy");
    }

    if (order.cancel_request_status === "PENDING") {
      await model.setCancelRequest(db, id, "APPROVED");
    }

    await doCancel(db, order, actor.id, reason);

    return { id, order_status: "CANCELLED" };
  }

  if (SELF_CANCEL.includes(order.order_status) &&
      ["UNPAID", "FAILED"].includes(order.payment_status)) {
    await doCancel(db, order, actor.id, reason);

    return { id, order_status: "CANCELLED" };
  }

  if (!REQUEST_CANCEL.includes(order.order_status)) {
    fail(409, "Đơn đã giao cho vận chuyển hoặc đã hoàn tất, không thể hủy");
  }

  if (order.cancel_request_status === "PENDING") fail(409, "Bạn đã gửi yêu cầu hủy cho đơn này");

  if (order.cancel_request_status === "REJECTED") {
    fail(409, "Cửa hàng đã từ chối yêu cầu hủy đơn này");
  }

  await model.setCancelRequest(db, id, "PENDING", reason);
  await model.history(db, order, order.order_status, actor.id, `Khách yêu cầu hủy: ${reason}`);

  return { id, order_status: order.order_status, cancel_request_status: "PENDING" };
});

// Manager duyet / tu choi yeu cau huy cua khach.
const reviewCancel = (id, approve, actor, note) => withTransaction(async (db) => {
  const order = await locked(db, id);

  if (order.cancel_request_status !== "PENDING") fail(409, "Đơn không có yêu cầu hủy đang chờ");

  if (!approve) {
    await model.setCancelRequest(db, id, "REJECTED");
    await model.history(db, order, order.order_status, actor.id,
      `Từ chối yêu cầu hủy${note ? `: ${note}` : ""}`);

    return { id, order_status: order.order_status, cancel_request_status: "REJECTED" };
  }

  if (!STAFF_CANCEL.includes(order.order_status)) fail(409, "Đơn không còn hủy được");

  await model.setCancelRequest(db, id, "APPROVED");
  await doCancel(db, order, actor.id, order.cancel_request_reason || note || "Đồng ý yêu cầu hủy");

  return { id, order_status: "CANCELLED", cancel_request_status: "APPROVED" };
});

// Customer yeu cau hoan tien / tra hang khi don da giao (chua hoan tat).
const requestRefund = (id, actor, reason) => withTransaction(async (db) => {
  const order = await locked(db, id, actor);

  if (order.order_status !== "DELIVERED") fail(409, "Chỉ yêu cầu trả hàng khi đơn đã giao");

  await model.change(db, id, "REFUND_REQUESTED", reason);
  await model.history(db, order, "REFUND_REQUESTED", actor.id, reason);

  return { id, order_status: "REFUND_REQUESTED" };
});

// Manager: dong y (hang ve kho, ghi nhan hoan tien) hoac tu choi (don ve lai Da giao).
const reviewRefund = (id, approve, actor, note) => withTransaction(async (db) => {
  const order = await locked(db, id);

  if (order.order_status !== "REFUND_REQUESTED") fail(409, "Đơn không có yêu cầu trả hàng");

  if (!approve) {
    await model.change(db, id, "DELIVERED");
    await model.history(db, order, "DELIVERED", actor.id,
      `Từ chối trả hàng${note ? `: ${note}` : ""}`);

    return { id, order_status: "DELIVERED" };
  }

  await restock(db, id);
  await model.change(db, id, "REFUNDED");

  if (order.payment_status === "PAID") await payments.orderPayment(db, id, "REFUNDED");

  await model.history(db, order, "REFUNDED", actor.id, note || "Đồng ý trả hàng, hoàn tiền");

  return { id, order_status: "REFUNDED" };
});

const saveNote = (id, note) => withTransaction(async (db) => {
  await locked(db, id);
  await model.setInternalNote(db, id, note);

  return { id, internal_note: note };
});

// Tu huy don thanh toan online qua han de tra hang ve kho (server.js goi dinh ky).
// Moi don mot transaction rieng: mot don loi khong chan cac don con lai.
const expireUnpaid = async (minutes = 30) => {
  let count = 0;

  for (const id of await model.staleUnpaid(pool, minutes)) {
    try {
      await withTransaction(async (db) => {
        const order = await model.lock(db, id);

        // Kiem tra lai sau khi khoa: khach hoac Manager co the vua thanh toan xong.
        if (order?.order_status !== "PENDING_PAYMENT" || order.payment_status === "PAID") return;

        await doCancel(db, order, null, `Tự hủy: quá ${minutes} phút chưa thanh toán`);
        count += 1;
      });
    } catch (error) {
      console.error(`Không tự hủy được đơn #${id}:`, error.message);
    }
  }

  return count;
};

module.exports = { list, detail, change, cancel, reviewCancel, requestRefund, reviewRefund,
  saveNote, expireUnpaid };
