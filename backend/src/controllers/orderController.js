const service = require("../services/orderService");
const { orderBody } = require("../utils/checkoutValidation");
const v = require("../utils/workflowValidation");
const { parseId } = require("../utils/catalogHelpers");
const present = require("../utils/presenters");

const create = async (req, res) => {
  const data = await service.create(req.user.id, orderBody(req.body));

  res.status(201).json({ success: true, message: "Đặt hàng thành công", data });
};

// Trang "Đơn hàng của tôi" doc data la MANG va tu loc theo tab, nen mac dinh tra toi da 100 don.
const mine = async (req, res) => {
  const { page, limit } = v.page(req.query, [], { limit: 100, max: 100 });
  const result = await service.list(req.user.id, page, limit);

  res.json({ success: true, data: result.items.map(present.order),
    pagination: result.pagination });
};

const detail = async (req, res) => {
  const data = await service.detail(req.user, parseId(req.params.id));

  // Ghi chu noi bo chi Manager/Admin thay (model chi lay cot nay khi xem voi quyen quan ly).
  res.json({ success: true, data: { ...present.order(data),
    ...(data.internal_note !== undefined ? { internal_note: data.internal_note } : {}) } });
};

module.exports = { create, mine, detail };
