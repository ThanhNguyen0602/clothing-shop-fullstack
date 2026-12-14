const { fail, parseId } = require("./catalogHelpers");
const { code: couponCode } = require("./couponValidation");

const object = (body, fields, required = fields) => {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !fields.includes(key)) ||
    required.some((key) => !Object.hasOwn(body, key))
  ) {
    fail(400, "Body thiếu trường hoặc có trường không được phép");
  }
};

const idNumber = (value) => {
  if (typeof value !== "number") fail(400, "ID trong JSON phải là number");

  return parseId(value);
};

const quantity = (value) => {
  if (!Number.isInteger(value) || value < 1 || value > 2147483647) {
    fail(400, "quantity phải là số nguyên dương hợp lệ");
  }

  return value;
};

const text = (value, max, field) => {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    [...value.trim()].length > max
  )
    fail(400, `${field} không hợp lệ`);

  return value.trim();
};

const cartBody = (body, adding = false) => {
  if (adding)
    object(
      body,
      ["product_id", "quantity", "variant_id"],
      ["product_id", "quantity"],
    );
  else object(body, ["quantity"]);

  if (!adding) return { quantity: quantity(body.quantity) };

  // Front-end gui variant_id = 0 khi san pham khong co phan loai.
  const noVariant =
    body.variant_id === undefined ||
    body.variant_id === null ||
    body.variant_id === 0;

  return {
    quantity: quantity(body.quantity),
    product_id: idNumber(body.product_id),
    variant_id: noVariant ? null : idNumber(body.variant_id),
  };
};

// Form Checkout cua front-end: { receiver_name, receiver_phone, shipping_address,
// payment_method: 'cod' | 'simulated', note }. Khong gui cart_item_ids => dat ca gio.
// Van nhan ten cu recipient_name/recipient_phone, cart_item_ids, shipping_method_id.
const orderBody = (body) => {
  const fields = [
    "cart_item_ids",
    "receiver_name",
    "receiver_phone",
    "recipient_name",
    "recipient_phone",
    "shipping_address",
    "shipping_method_id",
    "payment_method",
    "note",
    "coupon_code",
  ];
  object(body, fields, ["shipping_address", "payment_method"]);

  const ids = body.cart_item_ids;

  if (ids !== undefined) {
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > 100) {
      fail(400, "Chọn từ 1 đến 100 dòng giỏ hàng");
    }

    ids.forEach(idNumber);

    if (new Set(ids).size !== ids.length) fail(400, "cart_item_ids bị trùng");
  }

  const phone = text(
    body.receiver_phone ?? body.recipient_phone,
    20,
    "Số điện thoại",
  );

  if (!/^0\d{9,10}$/.test(phone))
    fail(400, "Số điện thoại gồm 10–11 số, bắt đầu bằng 0");

  const method =
    typeof body.payment_method === "string"
      ? body.payment_method.toUpperCase()
      : "";

  if (!["COD", "SIMULATED"].includes(method)) {
    fail(400, "Phương thức thanh toán phải là cod hoặc simulated");
  }

  const note =
    body.note === undefined ||
    body.note === null ||
    (typeof body.note === "string" && !body.note.trim())
      ? null
      : text(body.note, 3000, "Ghi chú");

  return {
    cart_item_ids: ids ?? null,
    recipient_phone: phone,
    payment_method: method,
    recipient_name: text(
      body.receiver_name ?? body.recipient_name,
      100,
      "Họ tên người nhận",
    ),
    shipping_address: text(body.shipping_address, 2000, "Địa chỉ giao hàng"),
    shipping_method_id:
      body.shipping_method_id === undefined || body.shipping_method_id === null
        ? null
        : idNumber(body.shipping_method_id),
    note,
    coupon_code:
      body.coupon_code === undefined ||
      body.coupon_code === null ||
      body.coupon_code === ""
        ? null
        : couponCode(body.coupon_code),
  };
};

module.exports = { cartBody, orderBody };
