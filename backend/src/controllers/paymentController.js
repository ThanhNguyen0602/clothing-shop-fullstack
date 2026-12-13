const service = require("../services/paymentService");
const v = require("../utils/workflowValidation");
const { parseId } = require("../utils/catalogHelpers");

const list = async (req, res) => {
  const data = await service.list(parseId(req.params.id), req.user.id);

  res.json({ success: true, data });
};

const create = async (req, res) => {
  v.object(req.body, []);

  const data = await service.create(parseId(req.params.id), req.user.id);

  res.json({ success: true, data });
};

const simulate = async (req, res) => {
  v.object(req.body, ["transaction_code", "status"]);

  const data = await service.simulate(parseId(req.params.id),
    v.text(req.body.transaction_code, 255),
    v.choice(req.body.status, ["SUCCESS", "FAILED"]), req.user.id);

  res.json({ success: true, data });
};

// Khach thao tac tren trang cong mo phong; tra ve ket qua da ky de chuyen sang trang ket qua.
const gateway = async (req, res) => {
  v.object(req.body, ["transaction_code", "status"]);

  const data = await service.gateway(parseId(req.params.id), req.user.id,
    v.text(req.body.transaction_code, 255), v.choice(req.body.status, ["SUCCESS", "FAILED"]));

  res.json({ success: true, data });
};

// GET /api/payments/callback?order_id&transaction_code&status&signature
const callback = async (req, res) => {
  const keys = ["order_id", "transaction_code", "status", "signature"];

  v.object(req.query, keys);

  const read = (key) => v.text(Array.isArray(req.query[key]) ? null : req.query[key], 255);
  const data = await service.callback(req.user.id, {
    order_id: parseId(req.query.order_id),
    transaction_code: read("transaction_code"),
    status: v.choice(req.query.status, ["SUCCESS", "FAILED"]),
    signature: read("signature")
  });

  res.json({ success: true, data,
    message: data.status === "SUCCESS" ? "Thanh toán thành công" : "Thanh toán thất bại" });
};

const collectCod = async (req, res) => {
  v.object(req.body, []);

  const data = await service.collectCod(parseId(req.params.id));

  res.json({ success: true, data });
};

const management = async (req, res) => {
  const data = await service.management(parseId(req.params.id));

  res.json({ success: true, data });
};

module.exports = { list, management, create, simulate, gateway, callback, collectCod };
