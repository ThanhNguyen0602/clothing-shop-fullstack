const { fail, parseId } = require("./catalogHelpers");

const object = (body, fields, required = fields) => {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some((key) => !fields.includes(key)) ||
      required.some((key) => !Object.hasOwn(body, key))) {
    fail(400, "Body thiếu trường hoặc có trường không được phép");
  }
};

const text = (value, max) => {
  if (typeof value !== "string" || !value.trim() ||
      [...value.trim()].length > max) fail(400, "Nội dung không hợp lệ");

  return value.trim();
};

const choice = (value, values) => {
  if (!values.includes(value)) fail(400, "Giá trị không được hỗ trợ");

  return value;
};

// options: { limit: mac dinh, max: toi da } cho cac man hinh front-end lay ca danh sach.
const page = (query, extra = [], options = {}) => {
  if (Object.keys(query).some((key) =>
    !["page", "limit", ...extra].includes(key))) fail(400, "Query không hợp lệ");

  const number = (value, fallback, max) => {
    if (value === undefined) return fallback;

    if (typeof value !== "string" || !/^[1-9]\d*$/.test(value) ||
        Number(value) > max) fail(400, "Phân trang không hợp lệ");

    return Number(value);
  };

  return { page: number(query.page, 1, 1000000),
    limit: number(query.limit, options.limit ?? 10, options.max ?? 50) };
};

// Tao danh gia: front-end gui order_id (don da hoan thanh), API cu gui order_item_id.
const review = (body, creating = false) => {
  const fields = ["rating", "title", "content"];

  if (creating) fields.push("order_item_id", "order_id");
  object(body, fields, ["rating", "content"]);

  if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
    fail(400, "Số sao là số nguyên từ 1 đến 5");
  }

  const ref = (key) => {
    if (body[key] === undefined || body[key] === null) return null;
    if (typeof body[key] !== "number") fail(400, `${key} trong JSON phải là number`);

    return parseId(body[key]);
  };

  const result = { rating: body.rating, content: text(body.content, 2000),
    title: body.title == null || body.title === "" ? null : text(body.title, 255) };

  if (!creating) return result;

  const orderItemId = ref("order_item_id");
  const orderId = ref("order_id");

  if (orderItemId === null && orderId === null) fail(400, "Thiếu mã đơn hàng (order_id)");

  return { ...result, order_item_id: orderItemId, order_id: orderId };
};

module.exports = { object, text, choice, page, review };
