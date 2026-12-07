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

const collectCod = async (req, res) => {
  v.object(req.body, []);

  const data = await service.collectCod(parseId(req.params.id));

  res.json({ success: true, data });
};

// POST /api/payments/:id/simulate  body { result: 'success' | 'failed' }  (:id la ma don)
const simulateCustomer = async (req, res) => {
  v.object(req.body, ["result"]);

  const result = v.choice(req.body.result, ["success", "failed"]);
  const data = await service.simulateForCustomer(parseId(req.params.id), req.user.id, result);

  res.json({ success: true,
    message: result === "success" ? "Thanh toán thành công" : "Thanh toán thất bại", data });
};

module.exports = { list, create, simulate, collectCod, simulateCustomer };
