const fs = require("fs");
const service = require("../services/productService");
const productSearch = require("../services/productSearchService");
const { productBody, productFormBody, variantBody, statusBody, restockBody } =
  require("../utils/catalogValidation");
const { parseId } = require("../utils/catalogHelpers");
const { parseProductQuery } = require("../utils/productQuery");
const present = require("../utils/presenters");

// GET /api/products va /api/products/search: { success, data: [...], pagination: { total, pages } }.
const listPublic = async (req, res) => {
  const query = parseProductQuery(req.query);
  const result = await productSearch.search(query);

  res.json({ success: true, data: result.data.map(present.product),
    pagination: result.pagination });
};

const listManagement = async (req, res) => {
  const rows = await service.listManagement();

  res.json({ success: true, data: rows.map(present.product) });
};

const detail = async (req, res) => {
  const item = await service.detail(parseId(req.params.id));

  res.json({ success: true, data: present.product(item) });
};

const detailManagement = async (req, res) => {
  const item = await service.detail(parseId(req.params.id), true);

  res.json({ success: true, data: present.product(item) });
};

// Front-end gui multipart/form-data (co the kem anh "image"); client JSON cu van dung productBody.
const isForm = (req) => req.is("multipart/form-data") || req.file;

const withUploadCleanup = async (req, work) => {
  try {
    return await work();
  } catch (error) {
    if (req.file) await fs.promises.unlink(req.file.path).catch(() => {});
    throw error;
  }
};

const create = async (req, res) => {
  const data = isForm(req)
    ? await service.saveForm(await withUploadCleanup(req, () => productFormBody(req.body)),
      null, req.file)
    : await service.save(productBody(req.body));

  res.status(201).json({ success: true, message: "Đã tạo sản phẩm", data: present.product(data) });
};

const update = async (req, res) => {
  const id = await withUploadCleanup(req, () => parseId(req.params.id));
  const data = isForm(req)
    ? await service.saveForm(await withUploadCleanup(req, () => productFormBody(req.body)),
      id, req.file)
    : await service.save(productBody(req.body), id);

  res.json({ success: true, message: "Đã cập nhật sản phẩm", data: present.product(data) });
};

// Body: { status: 'active' | 'inactive' | 'discontinued' } (khong phan biet hoa thuong).
const changeStatus = async (req, res) => {
  const id = parseId(req.params.id);
  const data = await service.changeStatus(id, statusBody(req.body));

  res.json({ success: true, data: present.product(data) });
};

const remove = async (req, res) => {
  await service.changeStatus(parseId(req.params.id), "DISCONTINUED");

  res.json({ success: true, message: "Đã ngừng kinh doanh sản phẩm" });
};

const addVariant = async (req, res) => {
  const data = await service.addVariant(parseId(req.params.id), variantBody(req.body));

  res.status(201).json({ success: true, data: present.product(data) });
};

const updateVariant = async (req, res) => {
  const data = await service.updateVariant(parseId(req.params.id),
    parseId(req.params.variantId), variantBody(req.body));

  res.json({ success: true, data: present.product(data) });
};

const removeVariant = async (req, res) => {
  const data = await service.removeVariant(parseId(req.params.id),
    parseId(req.params.variantId));

  res.json({ success: true, data: present.product(data) });
};

// POST /api/management/products/:id/restock { quantity, variant_id? }
const restock = async (req, res) => {
  const data = await service.restock(parseId(req.params.id), restockBody(req.body),
    { id: req.user.id, ip: req.ip });

  res.json({ success: true, data: present.product(data) });
};

module.exports = { listPublic, listManagement, detail,
  detailManagement, create, update, changeStatus, remove,
  addVariant, updateVariant, removeVariant, restock };
