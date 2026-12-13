const service = require("../services/orderWorkflowService");
const v = require("../utils/workflowValidation");
const { fail, parseId } = require("../utils/catalogHelpers");
const present = require("../utils/presenters");

const ORDER_STATUSES = ["PENDING_PAYMENT", "PENDING_CONFIRMATION", "CONFIRMED", "PROCESSING",
  "SHIPPING", "DELIVERED", "COMPLETED", "CANCELLED", "DELIVERY_FAILED", "REFUND_REQUESTED",
  "REFUNDED"];

// status: gia tri front-end (pending, confirmed, preparing...) hoac gia tri CSDL (CONFIRMED...).
const toDbStatuses = (value) => present.ORDER_STATUS_IN[value] ||
  (ORDER_STATUSES.includes(value) ? [value] : fail(400, "Trạng thái đơn không hợp lệ"));

// Trang Quan ly don doc data la MANG; mac dinh tra toi da 200 don moi nhat.
const list = async (req, res) => {
  const { page, limit } = v.page(req.query,
    ["status", "search", "cancel_request", "payment_method", "from", "to"], { limit: 200, max: 200 });
  const one = (key) => {
    if (req.query[key] === undefined || req.query[key] === "") return undefined;

    return v.text(Array.isArray(req.query[key]) ? null : req.query[key], 60);
  };
  const day = (key) => {
    const value = one(key);

    if (value === undefined) return undefined;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
      fail(400, `${key} phải có dạng YYYY-MM-DD`);
    }

    return value;
  };
  const status = one("status");
  const method = one("payment_method");

  if (method !== undefined && !["COD", "SIMULATED"].includes(method.toUpperCase())) {
    fail(400, "payment_method chỉ nhận cod hoặc simulated");
  }

  const from = day("from");
  const to = day("to");

  if (from && to && from > to) fail(400, "from không được sau to");

  const filters = { statuses: status ? toDbStatuses(status) : undefined, search: one("search"),
    cancelRequested: req.query.cancel_request === "pending",
    paymentMethod: method?.toUpperCase(), from, to };
  const result = await service.list(page, limit, filters);

  res.json({ success: true, data: result.items.map(present.order),
    pagination: result.pagination });
};

const detail = async (req, res) => {
  const data = await service.detail(parseId(req.params.id));

  // Ghi chu noi bo chi tra o API quan ly, khong tra cho khach.
  res.json({ success: true, data: { ...present.order(data), payments: data.payments,
    internal_note: data.internal_note ?? null } });
};

// Body: { status: 'confirmed' | 'preparing' | 'shipping' | 'delivered' | 'completed' | 'cancelled',
// reason? } (front-end) hoac { order_status: 'CONFIRMED' ... } (cu).
const change = async (req, res) => {
  v.object(req.body, ["status", "order_status", "reason"], []);

  const raw = req.body.status ?? req.body.order_status;
  const id = parseId(req.params.id);

  if (raw === "cancelled" || raw === "CANCELLED") {
    const reason = req.body.reason == null || req.body.reason === ""
      ? "Cửa hàng hủy đơn" : v.text(req.body.reason, 1000);
    const result = await service.cancel(id, req.user, reason);

    return res.json({ success: true, data: { ...result, status: "cancelled" } });
  }

  const [status] = typeof raw === "string" ? toDbStatuses(raw) : fail(400, "Thiếu trạng thái mới");
  v.choice(status, ["CONFIRMED", "PROCESSING", "SHIPPING", "DELIVERED", "COMPLETED",
    "DELIVERY_FAILED"]);

  const result = await service.change(id, status, req.user.id);

  return res.json({ success: true,
    data: { ...result, status: present.orderStatus(result.order_status) } });
};

const cancel = async (req, res) => {
  v.object(req.body, ["reason"], []);

  const reason = req.body.reason == null || req.body.reason === ""
    ? "Khách hàng hủy đơn" : v.text(req.body.reason, 1000);
  const data = await service.cancel(parseId(req.params.id), req.user, reason);
  const requested = data.cancel_request_status === "PENDING";

  res.json({ success: true,
    message: requested ? "Đã gửi yêu cầu hủy, cửa hàng sẽ phản hồi sớm" : "Đã hủy đơn hàng",
    data: { ...data, status: present.orderStatus(data.order_status),
      cancel_request_status: requested ? "pending" : undefined } });
};

// Body { action: 'approve' | 'reject', note? } cho yeu cau huy va yeu cau tra hang.
const decision = (body) => {
  v.object(body, ["action", "note"], ["action"]);

  const action = v.choice(body.action, ["approve", "reject"]);
  const note = body.note == null || body.note === "" ? null : v.text(body.note, 1000);

  return { approve: action === "approve", note };
};

const reviewCancel = async (req, res) => {
  const { approve, note } = decision(req.body);
  const data = await service.reviewCancel(parseId(req.params.id), approve, req.user, note);

  res.json({ success: true, message: approve ? "Đã đồng ý hủy đơn" : "Đã từ chối yêu cầu hủy",
    data: { ...data, status: present.orderStatus(data.order_status),
      cancel_request_status: data.cancel_request_status.toLowerCase() } });
};

const requestRefund = async (req, res) => {
  v.object(req.body, ["reason"]);

  const data = await service.requestRefund(parseId(req.params.id), req.user,
    v.text(req.body.reason, 1000));

  res.json({ success: true, message: "Đã gửi yêu cầu trả hàng",
    data: { ...data, status: present.orderStatus(data.order_status) } });
};

const reviewRefund = async (req, res) => {
  const { approve, note } = decision(req.body);
  const data = await service.reviewRefund(parseId(req.params.id), approve, req.user, note);

  res.json({ success: true, message: approve ? "Đã đồng ý trả hàng" : "Đã từ chối trả hàng",
    data: { ...data, status: present.orderStatus(data.order_status) } });
};

const saveNote = async (req, res) => {
  v.object(req.body, ["internal_note"]);

  const note = req.body.internal_note === null || req.body.internal_note === ""
    ? null : v.text(req.body.internal_note, 3000);
  const data = await service.saveNote(parseId(req.params.id), note);

  res.json({ success: true, message: "Đã lưu ghi chú nội bộ", data });
};

module.exports = { list, detail, change, cancel, reviewCancel, requestRefund, reviewRefund,
  saveNote };
