const { fail, parseId } = require("./catalogHelpers");

const object = (body, allowed, required) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    fail(400, "Body phải là một JSON object");
  }

  if (Object.keys(body).some((key) => !allowed.includes(key))) {
    fail(400, "Body có trường không được phép cập nhật");
  }

  if (required.some((key) => !Object.hasOwn(body, key))) {
    fail(400, "Thiếu trường bắt buộc");
  }
};

const text = (value, max, field, optional = false) => {
  if (optional && (value === undefined || value === null)) return null;
  if (typeof value !== "string") fail(400, `${field} phải là chuỗi`);

  const result = value.trim();

  if ((!optional && !result) || [...result].length > max) {
    fail(400, `${field} rỗng hoặc vượt quá ${max} ký tự`);
  }

  return result || null;
};

const slug = (value, max) => {
  const result = text(value, max, "slug");

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(result)) {
    fail(400, "slug chỉ gồm chữ thường không dấu, số và dấu gạch nối");
  }

  return result;
};

const url = (value, field, optional = false) => {
  const result = text(value, 500, field, optional);

  if (result === null) return null;

  let parsed;
  try { parsed = new URL(result); }
  catch { fail(400, `${field} không phải URL hợp lệ`); }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    fail(400, `${field} chỉ nhận URL http hoặc https`);
  }

  return result;
};

const integer = (value, field) => {
  if (!Number.isInteger(value) || value < 0 || value > 2147483647) {
    fail(400, `${field} phải là số nguyên không âm hợp lệ`);
  }

  return value;
};

const status = (value, allowed) => {
  if (!allowed.includes(value)) fail(400, "Trạng thái không hợp lệ");

  return value;
};

const money = (value, field) => {
  // Truyen chuoi de giu chinh xac gia tri DECIMAL(15,2).
  if (typeof value !== "string" ||
    !/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(value)) {
    fail(400, `${field} phải là chuỗi số không âm, tối đa 2 số lẻ`);
  }

  return value;
};

const categoryBody = (body) => {
  const fields = ["name", "slug", "description", "image_url",
    "status", "display_order"];

  object(body, fields, ["name", "slug", "status", "display_order"]);

  return {
    name: text(body.name, 100, "name"), slug: slug(body.slug, 150),
    description: text(body.description, 10000, "description", true),
    image_url: url(body.image_url, "image_url", true),
    status: status(body.status, ["ACTIVE", "INACTIVE"]),
    display_order: integer(body.display_order, "display_order")
  };
};

const productBody = (body) => {
  const fields = ["category_id", "brand_id", "sku", "name", "slug",
    "short_description", "description", "original_price", "sale_price",
    "stock_quantity", "status", "images"];

  object(body, fields, ["category_id", "sku", "name", "slug",
    "original_price", "sale_price", "stock_quantity", "status", "images"]);

  if (typeof body.category_id !== "number") {
    fail(400, "category_id phải là số nguyên dương");
  }

  if (!Array.isArray(body.images) || body.images.length > 10) {
    fail(400, "images phải là mảng, tối đa 10 URL");
  }

  const images = body.images.map((item) => url(item, "images"));
  if (new Set(images).size !== images.length) fail(400, "URL ảnh bị trùng");

  const brandId = body.brand_id === undefined || body.brand_id === null
    ? null : body.brand_id;

  if (brandId !== null && typeof brandId !== "number") {
    fail(400, "brand_id phải là number hoặc null");
  }

  if (brandId !== null) parseId(brandId);

  const original = money(body.original_price, "original_price");
  const sale = money(body.sale_price, "sale_price");

  if (Number(sale) > Number(original)) {
    fail(400, "Giá bán không được lớn hơn giá gốc");
  }

  return {
    category_id: parseId(body.category_id),
    brand_id: brandId,
    sku: text(body.sku, 50, "sku"), name: text(body.name, 255, "name"),
    slug: slug(body.slug, 255),
    short_description: text(body.short_description, 500,
      "short_description", true),
    description: text(body.description, 10000, "description", true),
    original_price: original, sale_price: sale,
    stock_quantity: integer(body.stock_quantity, "stock_quantity"),
    status: status(body.status, ["ACTIVE", "INACTIVE", "DISCONTINUED"]),
    images
  };
};

// So tu form (chuoi) hoac JSON (number) -> chuoi DECIMAL.
const moneyText = (value, field) => money(typeof value === "number" && Number.isFinite(value)
  ? String(value) : typeof value === "string" ? value.trim() : value, field);

const intValue = (value, field) => integer(typeof value === "string" && /^\d+$/.test(value.trim())
  ? Number(value.trim()) : value, field);

const upper = (value) => (typeof value === "string" ? value.trim().toUpperCase() : value);

// Biến thể: front-end gửi { color, size, stock, price_adjustment } (so); API cu gui
// { stock_quantity, price_adjustment: "chuoi", status }.
const variantBody = (body) => {
  object(body, ["sku", "color", "size", "price_adjustment", "stock_quantity", "stock", "status"],
    ["color", "size"]);

  return {
    sku: text(body.sku, 60, "sku", true),
    color: text(body.color, 50, "Màu"),
    size: text(body.size, 20, "Size"),
    price_adjustment: moneyText(body.price_adjustment ?? "0", "Điều chỉnh giá"),
    stock_quantity: intValue(body.stock_quantity ?? body.stock ?? 0, "Tồn kho"),
    status: status(upper(body.status ?? "ACTIVE"), ["ACTIVE", "INACTIVE"])
  };
};

// Nhap them hang tu dashboard: { quantity, variant_id } (variant_id bat buoc neu san pham co bien the).
const MAX_RESTOCK = 100000;

const restockBody = (body) => {
  object(body, ["quantity", "variant_id"], ["quantity"]);

  const quantity = intValue(body.quantity, "Số lượng nhập");

  if (quantity < 1 || quantity > MAX_RESTOCK) {
    fail(400, `Số lượng nhập phải từ 1 đến ${MAX_RESTOCK}`);
  }

  const variantId = body.variant_id === undefined || body.variant_id === null
    || body.variant_id === "" ? null : parseId(body.variant_id);

  return { quantity, variant_id: variantId };
};

const statusBody = (body) => {
  object(body, ["status"], ["status"]);

  return status(upper(body.status), ["ACTIVE", "INACTIVE", "DISCONTINUED"]);
};

// Form "Thêm/Sửa sản phẩm" cua front-end (multipart/form-data, moi gia tri la chuoi):
// name, price, sale_price (bo trong = khong giam), stock, category_id, brand (ten),
// description, short_description, status ('active' | 'inactive').
const productFormBody = (body) => {
  object(body || {}, ["name", "price", "sale_price", "stock", "category_id", "brand",
    "description", "short_description", "status"], ["name", "price", "category_id"]);

  const original = moneyText(body.price, "Giá gốc");
  const sale = body.sale_price === undefined || body.sale_price === null ||
    String(body.sale_price).trim() === "" ? original : moneyText(body.sale_price, "Giá khuyến mãi");

  if (Number(sale) > Number(original)) fail(400, "Giá khuyến mãi không được lớn hơn giá gốc");

  const optional = (value, max, field) =>
    (value === undefined || value === null ? null : text(String(value), max, field, true));

  return {
    name: text(body.name, 255, "Tên sản phẩm"),
    category_id: parseId(String(body.category_id).trim()),
    brand: optional(body.brand, 100, "Thương hiệu"),
    short_description: optional(body.short_description, 500, "Mô tả ngắn"),
    description: optional(body.description, 10000, "Mô tả chi tiết"),
    original_price: original,
    sale_price: sale,
    stock_quantity: intValue(body.stock ?? 0, "Tồn kho"),
    status: status(upper(body.status || "ACTIVE"), ["ACTIVE", "INACTIVE", "DISCONTINUED"])
  };
};

// Danh mục tu front-end: { name, description?, status? ('active' | 'inactive') };
// slug/display_order/image_url khong bat buoc (service tu dien).
const categoryFormBody = (body) => {
  object(body, ["name", "slug", "description", "image_url", "status", "display_order"], ["name"]);

  return {
    name: text(body.name, 100, "Tên danh mục"),
    slug: body.slug === undefined || body.slug === null || body.slug === "" ? undefined
      : slug(body.slug, 150),
    description: body.description === undefined ? undefined
      : text(body.description ?? "", 10000, "Mô tả", true),
    image_url: body.image_url === undefined ? undefined
      : url(body.image_url || null, "image_url", true),
    status: body.status === undefined ? undefined
      : status(upper(body.status), ["ACTIVE", "INACTIVE"]),
    display_order: body.display_order === undefined ? undefined
      : intValue(body.display_order, "display_order")
  };
};

module.exports = { categoryBody, productBody, variantBody, statusBody, restockBody,
  productFormBody, categoryFormBody };
