const service = require("../services/cartService");
const { cartBody } = require("../utils/checkoutValidation");
const { parseId } = require("../utils/catalogHelpers");

// Front-end (CartContext) doc data la MANG dong gio; tong tien kem theo o cap tren.
const send = (res, cart) => res.json({ success: true, data: cart.items,
  subtotal: cart.subtotal, can_checkout: cart.can_checkout });

const get = async (req, res) => {
  send(res, await service.get(req.user.id));
};

const add = async (req, res) => {
  send(res, await service.save(req.user.id, cartBody(req.body, true)));
};

const update = async (req, res) => {
  send(res, await service.save(req.user.id, cartBody(req.body), parseId(req.params.id)));
};

const remove = async (req, res) => {
  send(res, await service.remove(req.user.id, parseId(req.params.id)));
};

const clear = async (req, res) => {
  send(res, await service.remove(req.user.id));
};

module.exports = { get, add, update, remove, clear };
