const pool = require("../config/database");
const variants = require("./variantModel");
const limitClause = require("../utils/limitClause");

const insert = async (db, userId, body, totals, paymentId, code, status) => {
  const [result] = await db.execute(`INSERT INTO orders
    (order_code, user_id, recipient_name, recipient_phone, shipping_address,
     shipping_method_id, coupon_id, subtotal, shipping_fee, discount_amount, total_amount,
     payment_method_id, payment_status, order_status, note)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNPAID',
      ?, ?)`,
    [code, userId, body.recipient_name, body.recipient_phone,
      body.shipping_address, body.shipping_method_id, body.coupon_id ?? null, totals.subtotal,
      totals.shipping_fee, totals.discount_amount ?? "0.00", totals.total_amount, paymentId,
      status, body.note]);

  return result.insertId;
};

// line: { product, variant, quantity, unitPrice, lineTotal } do orderService tinh.
const addItem = async (db, orderId, line) => {
  const { product, variant, quantity } = line;

  await db.execute(`INSERT INTO order_items
    (order_id, product_id, variant_id, product_name, variant_label,
     unit_price, quantity, total_price)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [orderId, product.id, variant?.id ?? null, product.name, variants.label(variant),
      line.unitPrice, quantity, line.lineTotal]);

  const [result] = await db.execute(`UPDATE products
    SET stock_quantity = stock_quantity - ?
    WHERE id = ? AND stock_quantity >= ?`, [quantity, product.id, quantity]);

  if (result.affectedRows !== 1) throw new Error("Trừ kho không thành công");

  if (variant) await variants.deduct(db, variant.id, quantity);
};

const beginHistory = async (db, orderId, userId, status) => {
  await db.execute(`INSERT INTO order_status_histories
    (order_id, old_status, new_status, changed_by, note)
    VALUES (?, NULL, ?, ?, 'Customer tạo đơn')`,
    [orderId, status, userId]);
};

const list = async (userId, page, limit) => {
  const [rows] = await pool.execute(`SELECT o.id, o.order_code, o.subtotal,
    o.shipping_fee, o.discount_amount, o.total_amount, o.payment_status,
    pm.code AS payment_method, o.order_status, o.cancel_request_status, o.created_at
    FROM orders o JOIN payment_methods pm ON pm.id = o.payment_method_id
    WHERE o.user_id = ?
    ORDER BY o.id DESC ${limitClause(limit + 1, (page - 1) * limit)}`,
    [userId]);

  return { items: rows.slice(0, limit),
    pagination: { page, limit, has_next: rows.length > limit } };
};

// userId = null: Manager/Admin xem don bat ky.
const detail = async (db, userId, id) => {
  const owner = userId === null ? "" : "AND o.user_id = ?";
  const [rows] = await db.execute(`SELECT o.id, o.order_code, o.user_id, u.email,
    u.full_name AS customer_name, o.recipient_name,
    o.recipient_phone, o.shipping_address, o.shipping_method_id, o.payment_method_id,
    pm.code AS payment_method, o.subtotal, o.shipping_fee, o.discount_amount,
    o.total_amount, o.order_status, o.payment_status, o.note, o.cancel_reason,
    o.cancel_request_status, o.cancel_request_reason, o.coupon_id,
    ${userId === null ? "o.internal_note," : ""} o.created_at
    FROM orders o JOIN payment_methods pm ON pm.id = o.payment_method_id
    JOIN users u ON u.id = o.user_id
    WHERE o.id = ? ${owner}`, userId === null ? [id] : [id, userId]);

  if (!rows[0]) return null;

  // review_id != null: dong hang da duoc danh gia (moi order_item chi 1 review).
  const [items] = await db.execute(`SELECT oi.id, oi.product_id, oi.variant_id,
    oi.product_name, oi.variant_label, oi.unit_price, oi.quantity, oi.total_price,
    r.id AS review_id FROM order_items oi
    LEFT JOIN reviews r ON r.order_item_id = oi.id
    WHERE oi.order_id = ? ORDER BY oi.id`, [id]);

  const [history] = await db.execute(`SELECT old_status, new_status, note,
    created_at FROM order_status_histories WHERE order_id = ? ORDER BY id`, [id]);

  return { ...rows[0], items, history };
};

module.exports = { insert, addItem, beginHistory, list, detail };
