const { fail, parseId } = require("./catalogHelpers");

// Cot thong ke front-end hien tren the san pham: diem/so danh gia hien, so luong da ban
// (tinh theo don COMPLETED, giong cach xep best_selling).
const STATS_COLUMNS = `
  (SELECT COALESCE(AVG(r.rating), 0) FROM reviews r
    WHERE r.product_id = p.id AND r.status = 'VISIBLE') AS avg_rating,
  (SELECT COUNT(*) FROM reviews r
    WHERE r.product_id = p.id AND r.status = 'VISIBLE') AS review_count,
  (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE oi.product_id = p.id AND o.order_status = 'COMPLETED') AS sold_count`;

const SORTS = Object.freeze({
  newest: "p.created_at DESC, p.id DESC",
  price_asc: "p.sale_price ASC, p.id ASC",
  price_desc: "p.sale_price DESC, p.id ASC",
  name_asc: "p.name ASC, p.id ASC",
  name_desc: "p.name DESC, p.id ASC",
  // So luong ban trong don COMPLETED; chua ban thi xep theo moi nhat
  best_selling: `(SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE oi.product_id = p.id AND o.order_status = 'COMPLETED') DESC,
    p.created_at DESC, p.id DESC`,
  // Diem trung binh danh gia hien; bang diem thi san pham nhieu danh gia hon dung truoc.
  best_rated: `(SELECT COALESCE(AVG(r.rating), 0) FROM reviews r
    WHERE r.product_id = p.id AND r.status = 'VISIBLE') DESC,
    (SELECT COUNT(*) FROM reviews r
    WHERE r.product_id = p.id AND r.status = 'VISIBLE') DESC,
    p.created_at DESC, p.id DESC`,
});

const read = (query, key) => {
  const value = query[key];

  if (value === undefined) return undefined;

  if (typeof value !== "string") {
    fail(400, `${key} chỉ được xuất hiện một lần và phải là chuỗi`);
  }

  return value;
};

const positive = (value, fallback, max, key) => {
  if (value === undefined) return fallback;

  if (!/^[1-9]\d*$/.test(value) || Number(value) > max) {
    fail(400, `${key} phải là số nguyên từ 1 đến ${max}`);
  }

  return Number(value);
};

const price = (value, key) => {
  if (value === undefined || value === "") return undefined;

  if (!/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(value)) {
    fail(400, `${key} phải là số không âm, tối đa 13 số nguyên và 2 số lẻ`);
  }

  return value;
};

const cents = (value) => {
  const [whole, decimal = ""] = value.split(".");

  return BigInt(whole) * 100n + BigInt(decimal.padEnd(2, "0"));
};

// Front-end gui inStock=true / onSale=true; van nhan 0/1 nhu truoc.
const flag = (value, key) => {
  if (value === undefined || value === "") return undefined;

  if (!["0", "1", "true", "false"].includes(value)) {
    fail(400, `${key} chỉ nhận true/false hoặc 0/1`);
  }

  return value === "1" || value === "true";
};

// category: mot id hoac danh sach "1,2,5" (trang nhom hang Ao/Quan/Phu kien).
const categoryList = (value) => {
  if (value === undefined || value === "") return undefined;

  const ids = value.split(",").map((item) => item.trim()).filter(Boolean);

  if (!ids.length || ids.length > 50) fail(400, "category không hợp lệ");

  return [...new Set(ids.map(parseId))];
};

const parseProductQuery = (query) => {
  const allowed = ["search", "q", "category", "brand", "minPrice", "maxPrice",
    "inStock", "onSale", "sort", "page", "limit"];

  if (Object.keys(query).some((key) => !allowed.includes(key))) {
    fail(400, "Query có tham số không được hỗ trợ");
  }

  const values = Object.fromEntries(allowed.map((key) => [key, read(query, key)]));
  const search = (values.q ?? values.search ?? "").trim();

  if ([...search].length > 100) fail(400, "search tối đa 100 ký tự");

  const sort = values.sort ?? "newest";

  if (!Object.hasOwn(SORTS, sort)) fail(400, "Kiểu sắp xếp không hợp lệ");

  const minPrice = price(values.minPrice, "minPrice");
  const maxPrice = price(values.maxPrice, "maxPrice");

  if (minPrice !== undefined && maxPrice !== undefined &&
    cents(minPrice) > cents(maxPrice)) {
    fail(400, "minPrice không được lớn hơn maxPrice");
  }

  const page = positive(values.page, 1, 1000000, "page");
  const limit = positive(values.limit, 12, 100, "limit");

  return {
    search, sort, minPrice, maxPrice, page, limit,
    offset: (page - 1) * limit,
    categories: categoryList(values.category),
    brand: values.brand === undefined || values.brand === "" ? undefined : parseId(values.brand),
    inStock: flag(values.inStock, "inStock"),
    onSale: flag(values.onSale, "onSale")
  };
};

module.exports = { SORTS, STATS_COLUMNS, parseProductQuery };
