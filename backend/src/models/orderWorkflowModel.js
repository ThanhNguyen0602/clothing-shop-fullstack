const variants = require("./variantModel");
const limitClause = require("../utils/limitClause");

const lock = async (db, id) => {
  const [rows] = await db.execute(`SELECT o.*, pm.code AS payment_method
    FROM orders o JOIN payment_methods pm ON pm.id = o.payment_method_id
    WHERE o.id = ? FOR UPDATE`, [id]);

  return rows[0];
};

const escapeLike = (value) => value.replace(/[!%_]/g, (char) => `!${char}`);

const list = async (db, page, limit, filters = {}) => {
  const conditions = ["1 = 1"];
  const params = [];

  // filters.statuses: mot hoac nhieu trang thai CSDL (vd "pending" = 2 trang thai cho).
  if (filters.statuses?.length) {
    conditions.push(`o.order_status IN (${filters.statuses.map(() => "?").join(", ")})`);
    params.push(...filters.statuses);
  }

  if (filters.cancelRequested) conditions.push("o.cancel_request_status = 'PENDING'");

  if (filters.search) {
    // "#12" hoac "12": dung ma don hien tren giao dien. Chu: ma ORD-, ten nguoi nhan, email.
    if (/^#?\d+$/.test(filters.search)) {
      conditions.push("o.id = ?");
      params.push(Number(filters.search.replace("#", "")));
    } else {
      const pattern = `%${escapeLike(filters.search)}%`;
      conditions.push(`(o.order_code LIKE ? ESCAPE '!' OR o.recipient_name LIKE ? ESCAPE '!'
        OR u.email LIKE ? ESCAPE '!')`);
      params.push(pattern, pattern, pattern);
    }
  }

  if (filters.paymentMethod) {
    conditions.push("pm.code = ?");
    params.push(filters.paymentMethod);
  }

  if (filters.from) {
    conditions.push("o.created_at >= ?");
    params.push(`${filters.from} 00:00:00`);
  }

  if (filters.to) {
    conditions.push("o.created_at < DATE_ADD(?, INTERVAL 1 DAY)");
    params.push(filters.to);
  }

  const [rows] = await db.execute(`SELECT o.id, o.order_code, o.user_id, u.email,
    u.full_name AS customer_name, o.recipient_name, o.recipient_phone, o.subtotal,
    o.shipping_fee, o.total_amount, o.order_status, o.payment_status,
    pm.code AS payment_method, o.cancel_request_status, o.created_at
    FROM orders o JOIN payment_methods pm ON pm.id = o.payment_method_id
    JOIN users u ON u.id = o.user_id
    WHERE ${conditions.join(" AND ")}
    ORDER BY o.id DESC ${limitClause(limit + 1, (page - 1) * limit)}`,
    params);

  return { items: rows.slice(0, limit),
    pagination: { page, limit, has_next: rows.length > limit } };
};

const detail = async (db, id) => {
  const [rows] = await db.execute(`SELECT o.*, pm.code AS payment_method
    FROM orders o JOIN payment_methods pm ON pm.id = o.payment_method_id
    WHERE o.id = ?`, [id]);

  if (!rows[0]) return null;

  const [items] = await db.execute(`SELECT * FROM order_items
    WHERE order_id = ? ORDER BY id`, [id]);
  const [history] = await db.execute(`SELECT * FROM order_status_histories
    WHERE order_id = ? ORDER BY id`, [id]);
  const [payments] = await db.execute(`SELECT id, transaction_code, amount, status,
    paid_at, created_at FROM payments WHERE order_id = ? ORDER BY id DESC`, [id]);

  return { ...rows[0], items, history, payments };
};

const change = async (db, id, status, reason = null) => {
  await db.execute(`UPDATE orders SET order_status = ?,
    cancel_reason = COALESCE(?, cancel_reason) WHERE id = ?`,
    [status, reason, id]);
};

const history = async (db, order, next, userId, note) => {
  await db.execute(`INSERT INTO order_status_histories
    (order_id, old_status, new_status, changed_by, note)
    VALUES (?, ?, ?, ?, ?)`, [order.id, order.order_status, next, userId, note]);
};

const items = async (db, id) => {
  const [rows] = await db.execute(`SELECT product_id, variant_id, quantity
    FROM order_items WHERE order_id = ? ORDER BY product_id, id`, [id]);

  return rows;
};

const restore = async (db, productId, quantity, variantId = null) => {
  const [rows] = await db.execute(`SELECT stock_quantity FROM products
    WHERE id = ? FOR UPDATE`, [productId]);

  if (!rows[0] || rows[0].stock_quantity > 2147483647 - quantity) {
    const error = new Error("Kho không thể nhận số lượng hoàn");
    error.statusCode = 409;
    throw error;
  }

  await db.execute(`UPDATE products SET stock_quantity = stock_quantity + ?
    WHERE id = ?`, [quantity, productId]);

  if (variantId) await variants.restore(db, variantId, quantity);
};

const cancelAttempts = async (db, id) => {
  await db.execute(`UPDATE payments SET status = 'CANCELLED'
    WHERE order_id = ? AND status = 'PENDING'`, [id]);
};

// status: PENDING (khach vua gui, kem ly do) | APPROVED | REJECTED.
const setCancelRequest = async (db, id, status, reason = null) => {
  await db.execute(`UPDATE orders SET cancel_request_status = ?,
    cancel_request_reason = COALESCE(?, cancel_request_reason),
    cancel_requested_at = IF(? = 'PENDING', NOW(), cancel_requested_at) WHERE id = ?`,
  [status, reason, status, id]);
};

const setInternalNote = async (db, id, note) => {
  await db.execute("UPDATE orders SET internal_note = ? WHERE id = ?", [note, id]);
};

module.exports = { lock, list, detail, change, history,
  items, restore, cancelAttempts, setCancelRequest, setInternalNote };
