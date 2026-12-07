const service = require("../services/categoryService");
const { categoryFormBody } = require("../utils/catalogValidation");
const { parseId } = require("../utils/catalogHelpers");
const present = require("../utils/presenters");

const listPublic = async (req, res) => {
  const rows = await service.listPublic();

  res.json({ success: true, data: rows.map(present.category) });
};

// Ca danh muc dang an (Manager/Admin): GET /categories/all va /management/categories.
const listManagement = async (req, res) => {
  const rows = await service.listManagement();

  res.json({ success: true, data: rows.map(present.category) });
};

const detail = async (req, res) => {
  const data = await service.detail(parseId(req.params.id));

  res.json({ success: true, data: present.category(data) });
};

const create = async (req, res) => {
  const data = await service.create(categoryFormBody(req.body));

  res.status(201).json({ success: true, message: "Đã thêm danh mục",
    data: present.category(data) });
};

const update = async (req, res) => {
  const id = parseId(req.params.id);
  const data = await service.update(id, categoryFormBody(req.body));

  res.json({ success: true, message: "Đã cập nhật danh mục", data: present.category(data) });
};

const remove = async (req, res) => {
  await service.remove(parseId(req.params.id));

  res.json({ success: true, message: "Đã xóa danh mục" });
};

module.exports = { listPublic, listManagement, detail, create, update, remove };
