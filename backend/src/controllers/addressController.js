const service = require("../services/addressService");
const { addressBody } = require("../utils/addressValidation");
const { parseId } = require("../utils/catalogHelpers");
const present = require("../utils/presenters");

// Moi thao tac tra lai ca so dia chi (mang) da them truong phone/address cho front-end.
const send = (res, rows, status = 200) =>
  res.status(status).json({ success: true, data: rows.map(present.address) });

const list = async (req, res) => {
  send(res, await service.list(req.user.id));
};

const create = async (req, res) => {
  send(res, await service.create(req.user.id, addressBody(req.body)), 201);
};

const update = async (req, res) => {
  send(res, await service.update(req.user.id, parseId(req.params.id), addressBody(req.body)));
};

const setDefault = async (req, res) => {
  send(res, await service.setDefault(req.user.id, parseId(req.params.id)));
};

const remove = async (req, res) => {
  send(res, await service.remove(req.user.id, parseId(req.params.id)));
};

module.exports = { list, create, update, setDefault, remove };
