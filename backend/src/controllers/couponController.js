const service = require("../services/couponService");
const v = require("../utils/couponValidation");
const w = require("../utils/workflowValidation");
const { parseId } = require("../utils/catalogHelpers");

const actor = (req) => ({ id: req.user.id, ip: req.ip });

const present = (row) => row && ({
  ...row,
  discount_type: row.discount_type.toLowerCase(),
  status: row.status.toLowerCase(),
  used_count: row.used_count === undefined ? undefined : Number(row.used_count)
});

// POST /api/coupons/validate { code, subtotal }: xem truoc so tien giam o trang Thanh toan.
const validate = async (req, res) => {
  w.object(req.body, ["code", "subtotal"]);

  const data = await service.preview(v.code(req.body.code), req.user.id,
    v.amount(req.body.subtotal, "Tạm tính"));

  res.json({ success: true, message: "Áp dụng mã giảm giá thành công", data });
};

const list = async (req, res) => {
  res.json({ success: true, data: (await service.list()).map(present) });
};

const create = async (req, res) => {
  const data = await service.create(v.couponBody(req.body), actor(req));

  res.status(201).json({ success: true, message: "Đã tạo mã giảm giá", data: present(data) });
};

const update = async (req, res) => {
  const data = await service.update(parseId(req.params.id), v.couponBody(req.body), actor(req));

  res.json({ success: true, message: "Đã cập nhật mã giảm giá", data: present(data) });
};

const remove = async (req, res) => {
  const data = await service.remove(parseId(req.params.id), actor(req));

  res.json({ success: true,
    message: data.deleted ? "Đã xoá mã giảm giá" : "Mã đã được dùng nên chỉ ngừng áp dụng", data });
};

module.exports = { validate, list, create, update, remove };
