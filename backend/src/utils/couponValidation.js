const { fail } = require("./catalogHelpers");
const v = require("./workflowValidation");

const CODE = /^[A-Z0-9_-]{3,50}$/;

// Ma nhap tu khach: khong phan biet hoa thuong, bo khoang trang.
const code = (value) => {
  const result = typeof value === "string" ? value.trim().toUpperCase() : "";

  if (!CODE.test(result)) fail(400, "Mã giảm giá gồm 3–50 ký tự chữ, số, - hoặc _");

  return result;
};

const amount = (value, field, nullable = false) => {
  if (nullable && (value === null || value === undefined || value === "")) return null;

  const text = typeof value === "number" ? String(value) : value;

  if (typeof text !== "string" || !/^(0|[1-9]\d{0,12})(\.\d{1,2})?$/.test(text.trim())) {
    fail(400, `${field} phải là số tiền hợp lệ`);
  }

  return text.trim();
};

const count = (value, field, nullable = false) => {
  if (nullable && (value === null || value === undefined || value === "")) return null;

  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < 1 || number > 1000000) {
    fail(400, `${field} phải là số nguyên dương`);
  }

  return number;
};

const date = (value, field) => {
  const parsed = typeof value === "string" ? new Date(value) : null;

  if (!parsed || Number.isNaN(parsed.getTime())) fail(400, `${field} không hợp lệ`);

  return parsed;
};

// Body tao/sua ma giam gia tu trang Quan ly ma giam gia.
const couponBody = (body) => {
  v.object(body, ["code", "description", "discount_type", "discount_value", "max_discount",
    "min_order_amount", "usage_limit", "usage_per_user", "start_date", "end_date", "status"],
  ["code", "discount_type", "discount_value", "start_date", "end_date"]);

  const type = v.choice(String(body.discount_type).toUpperCase(), ["PERCENT", "FIXED"]);
  const value = amount(body.discount_value, "Giá trị giảm");

  if (Number(value) <= 0) fail(400, "Giá trị giảm phải lớn hơn 0");

  if (type === "PERCENT" && Number(value) > 100) fail(400, "Giảm theo % tối đa 100");

  const start = date(body.start_date, "Ngày bắt đầu");
  const end = date(body.end_date, "Ngày kết thúc");

  if (end < start) fail(400, "Ngày kết thúc phải sau ngày bắt đầu");

  const description = body.description == null || body.description === ""
    ? null : v.text(body.description, 500);

  return {
    code: code(body.code), description, discount_type: type, discount_value: value,
    max_discount: type === "PERCENT" ? amount(body.max_discount, "Giảm tối đa", true) : null,
    min_order_amount: amount(body.min_order_amount ?? "0", "Đơn tối thiểu"),
    usage_limit: count(body.usage_limit, "Tổng lượt dùng", true),
    usage_per_user: count(body.usage_per_user ?? 1, "Lượt dùng mỗi khách"),
    start_date: start, end_date: end,
    status: v.choice(String(body.status ?? "ACTIVE").toUpperCase(), ["ACTIVE", "INACTIVE"])
  };
};

module.exports = { code, couponBody, amount };
