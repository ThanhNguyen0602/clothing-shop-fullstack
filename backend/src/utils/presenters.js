// Chuyen du lieu tu CSDL sang dang ma front-end (front-end/src) dang doc.
// CSDL giu gia tri chu HOA (ACTIVE, COMPLETED, COD...), front-end dung chu thuong
// va mot so ten truong khac (name, price, stock, total...).

const lower = (value) => (typeof value === "string" ? value.toLowerCase() : value);

// Trang thai don: CSDL -> front-end (front-end/src/utils/format.js ORDER_STATUS).
const ORDER_STATUS_OUT = {
  PENDING_PAYMENT: "pending",
  PENDING_CONFIRMATION: "pending",
  CONFIRMED: "confirmed",
  PROCESSING: "preparing",
  SHIPPING: "shipping",
  DELIVERED: "delivered",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  DELIVERY_FAILED: "delivery_failed",
  REFUND_REQUESTED: "refund_requested",
  REFUNDED: "refunded"
};

// Trang thai don: front-end -> CSDL (dung khi Manager chuyen trang thai hoac loc).
const ORDER_STATUS_IN = {
  pending: ["PENDING_PAYMENT", "PENDING_CONFIRMATION"],
  confirmed: ["CONFIRMED"],
  preparing: ["PROCESSING"],
  shipping: ["SHIPPING"],
  delivered: ["DELIVERED"],
  completed: ["COMPLETED"],
  cancelled: ["CANCELLED"],
  delivery_failed: ["DELIVERY_FAILED"],
  refund_requested: ["REFUND_REQUESTED"],
  refunded: ["REFUNDED"]
};

const orderStatus = (value) => ORDER_STATUS_OUT[value] || lower(value);

const user = (row) => row && ({
  id: row.id,
  name: row.full_name,
  full_name: row.full_name,
  email: row.email,
  phone: row.phone ?? null,
  avatar: row.avatar ?? null,
  role: lower(row.role),
  status: lower(row.status),
  is_active: row.status === "ACTIVE",
  ...(row.created_at ? { created_at: row.created_at } : {})
});

const addressLine = (row) => [row.street_address, row.ward, row.district, row.province]
  .filter((part) => part && String(part).trim()).join(", ");

const address = (row) => ({
  ...row,
  phone: row.recipient_phone,
  address: addressLine(row),
  is_default: Boolean(row.is_default)
});

const variant = (row) => ({
  ...row,
  stock: row.stock_quantity,
  status: lower(row.status)
});

const product = (row) => {
  if (!row) return row;

  const { original_price: price, stock_quantity: stock, thumbnail, brand_name: brand,
    ...rest } = row;

  return {
    ...rest,
    price,
    stock,
    available_stock: stock,
    image: thumbnail ?? null,
    brand: brand ?? null,
    status: lower(row.status),
    avg_rating: row.avg_rating === undefined ? undefined : Number(Number(row.avg_rating).toFixed(1)),
    review_count: row.review_count === undefined ? undefined : Number(row.review_count),
    sold_count: row.sold_count === undefined ? undefined : Number(row.sold_count),
    ...(row.images ? { images: row.images } : {}),
    ...(row.variants ? { variants: row.variants.map(variant) } : {})
  };
};

const category = (row) => row && ({ ...row, status: lower(row.status) });

const orderItem = (row) => {
  const [color = null, size = null] = row.variant_label ? row.variant_label.split(" / ") : [];

  return {
    id: row.id,
    product_id: row.product_id,
    variant_id: row.variant_id ?? null,
    product_name: row.product_name,
    variant_label: row.variant_label ?? null,
    color,
    size,
    unit_price: row.unit_price,
    quantity: row.quantity,
    subtotal: row.total_price,
    reviewed: row.review_id !== undefined ? row.review_id !== null : undefined
  };
};

const order = (row) => ({
  id: row.id,
  order_code: row.order_code,
  user_id: row.user_id,
  email: row.email,
  customer_name: row.customer_name,
  receiver_name: row.recipient_name,
  receiver_phone: row.recipient_phone,
  shipping_address: row.shipping_address,
  note: row.note ?? null,
  status: orderStatus(row.order_status),
  order_status: row.order_status,
  payment_method: lower(row.payment_method),
  payment_status: lower(row.payment_status),
  subtotal: row.subtotal,
  shipping_fee: row.shipping_fee,
  discount_amount: row.discount_amount,
  total: row.total_amount,
  cancel_reason: row.cancel_reason ?? null,
  cancel_request_status: lower(row.cancel_request_status) ?? null,
  cancel_request_reason: row.cancel_request_reason ?? null,
  coupon_id: row.coupon_id ?? null,
  created_at: row.created_at,
  ...(row.items ? { items: row.items.map(orderItem) } : {}),
  ...(row.history ? {
    history: row.history.map((item) => ({
      old_status: item.old_status ? orderStatus(item.old_status) : null,
      new_status: orderStatus(item.new_status),
      note: item.note ?? null,
      created_at: item.created_at
    }))
  } : {})
});

const review = (row) => ({
  ...row,
  name: row.user_name,
  status: lower(row.status)
});

module.exports = { lower, ORDER_STATUS_IN, orderStatus, user, address, product,
  variant, category, order, review };
