const { fail } = require("./catalogHelpers");

// Nhan ca dang front-end { recipient_name, phone, address, is_default }
// lan dang day du { recipient_phone, province, district, ward, street_address, note }.
const fields = ["recipient_name", "recipient_phone", "phone", "address", "province",
  "district", "ward", "street_address", "note", "is_default"];

const text = (value, max, field, optional = false) => {
  if (optional && (value === undefined || value === null || value === "")) return null;

  if (typeof value !== "string" || !value.trim() || [...value.trim()].length > max) {
    fail(400, `${field} không hợp lệ`);
  }

  return value.trim();
};

const addressBody = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some((key) => !fields.includes(key))) {
    fail(400, "Body có trường không được phép");
  }

  const phone = text(body.recipient_phone ?? body.phone, 20, "Số điện thoại");

  if (!/^0\d{9,10}$/.test(phone)) fail(400, "Số điện thoại gồm 10–11 số, bắt đầu bằng 0");

  if (body.is_default !== undefined && typeof body.is_default !== "boolean") {
    fail(400, "is_default phải là true hoặc false");
  }

  // Front-end gui ca dia chi trong mot o "address": luu vao street_address.
  const street = text(body.street_address ?? body.address, 255, "Địa chỉ");

  return {
    recipient_name: text(body.recipient_name, 100, "Tên người nhận"),
    recipient_phone: phone,
    province: text(body.province, 100, "province", true) ?? "",
    district: text(body.district, 100, "district", true),
    ward: text(body.ward, 100, "ward", true) ?? "",
    street_address: street,
    note: text(body.note, 1000, "note", true),
    is_default: body.is_default === true
  };
};

module.exports = { addressBody };
