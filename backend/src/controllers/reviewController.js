const service = require("../services/reviewService");
const v = require("../utils/workflowValidation");
const { parseId } = require("../utils/catalogHelpers");
const present = require("../utils/presenters");

// Front-end (ProductReviews) doc data la MANG danh gia; tong hop kem o summary.
const list = async (req, res) => {
  const { page, limit } = v.page(req.query, [], { limit: 50, max: 100 });
  const result = await service.list(parseId(req.params.productId), page, limit);

  res.json({ success: true, data: result.items.map(present.review),
    summary: result.summary, pagination: result.pagination });
};

// Body front-end: { order_id, rating, content }; van nhan { order_item_id, ... }.
const create = async (req, res) => {
  const data = await service.create(req.user.id,
    parseId(req.params.productId), v.review(req.body, true));

  res.status(201).json({ success: true, message: "Đã gửi đánh giá", data: present.review(data) });
};

const edit = async (req, res) => {
  const data = await service.edit(parseId(req.params.id), req.user.id,
    v.review(req.body));

  res.json({ success: true, data: present.review(data) });
};

const remove = async (req, res) => {
  const data = await service.remove(parseId(req.params.id), req.user.id);

  res.json({ success: true, data });
};

// Body: { status: 'visible' | 'hidden', reason? } (khong phan biet hoa thuong).
const moderate = async (req, res) => {
  v.object(req.body, ["status", "reason"], ["status"]);

  const status = v.choice(typeof req.body.status === "string"
    ? req.body.status.toUpperCase() : req.body.status, ["VISIBLE", "HIDDEN"]);
  // Buoi 16: an danh gia bat buoc co ly do de Customer biet vi sao.
  const reason = status === "HIDDEN" ? v.text(req.body.reason, 1000) : null;
  const data = await service.moderate(parseId(req.params.id), status, reason);

  res.json({ success: true, data: { ...data, status: status.toLowerCase() } });
};

const management = async (req, res) => {
  const { page, limit } = v.page(req.query, [], { limit: 200, max: 200 });
  const result = await service.management(page, limit);

  res.json({ success: true, data: result.items.map(present.review),
    pagination: result.pagination });
};

// GET /api/reviews/my-reviews: ID Customer chi lay tu token, khong nhan user_id tren query.
const mine = async (req, res) => {
  const { page, limit } = v.page(req.query);
  const data = await service.mine(req.user.id, page, limit);

  res.json({ success: true, data: { ...data, items: data.items.map(present.review) } });
};

module.exports = { list, create, edit, remove, moderate, management, mine };
