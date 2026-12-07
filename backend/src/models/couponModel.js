// Ma giam gia. Ham nhan db (connection cua transaction) nhu cac model khac.

const COLUMNS = `c.id, c.code, c.description, c.discount_type, c.discount_value, c.max_discount,
  c.min_order_amount, c.usage_limit, c.usage_per_user, c.start_date, c.end_date, c.status`;

// So lan da dung: khong tinh don da huy (huy don thi ma duoc tra lai).
const USED = `(SELECT COUNT(*) FROM coupon_usages cu JOIN orders o ON o.id = cu.order_id
  WHERE cu.coupon_id = c.id AND o.order_status <> 'CANCELLED')`;

const list = async (db) => {
  const [rows] = await db.execute(`SELECT ${COLUMNS}, ${USED} AS used_count
    FROM coupons c ORDER BY c.id DESC`);

  return rows;
};

const find = async (db, id) => {
  const [rows] = await db.execute(`SELECT ${COLUMNS}, ${USED} AS used_count
    FROM coupons c WHERE c.id = ?`, [id]);

  return rows[0];
};

// Khoa dong ma giam gia de hai don dong thoi khong vuot usage_limit.
const lockByCode = async (db, code) => {
  const [rows] = await db.execute(`SELECT ${COLUMNS},
    (c.start_date <= NOW() AND c.end_date >= NOW()) AS in_time
    FROM coupons c WHERE c.code = ? FOR UPDATE`, [code]);

  return rows[0];
};

const usage = async (db, couponId, userId) => {
  const [rows] = await db.execute(`SELECT COUNT(*) AS total,
    COALESCE(SUM(cu.user_id = ?), 0) AS mine
    FROM coupon_usages cu JOIN orders o ON o.id = cu.order_id
    WHERE cu.coupon_id = ? AND o.order_status <> 'CANCELLED'`, [userId, couponId]);

  return { total: Number(rows[0].total), mine: Number(rows[0].mine) };
};

const recordUsage = async (db, couponId, userId, orderId, discount) => {
  await db.execute(`INSERT INTO coupon_usages (coupon_id, user_id, order_id, discount_amount)
    VALUES (?, ?, ?, ?)`, [couponId, userId, orderId, discount]);
};

const FIELDS = ["code", "description", "discount_type", "discount_value", "max_discount",
  "min_order_amount", "usage_limit", "usage_per_user", "start_date", "end_date", "status"];

const insert = async (db, data) => {
  const [result] = await db.execute(`INSERT INTO coupons (${FIELDS.join(", ")})
    VALUES (${FIELDS.map(() => "?").join(", ")})`, FIELDS.map((key) => data[key]));

  return result.insertId;
};

const update = async (db, id, data) => {
  await db.execute(`UPDATE coupons SET ${FIELDS.map((key) => `${key} = ?`).join(", ")}
    WHERE id = ?`, [...FIELDS.map((key) => data[key]), id]);
};

const used = async (db, id) => {
  const [rows] = await db.execute("SELECT COUNT(*) AS n FROM coupon_usages WHERE coupon_id = ?", [id]);

  return Number(rows[0].n) > 0;
};

const remove = async (db, id) => {
  await db.execute("DELETE FROM coupons WHERE id = ?", [id]);
};

const setStatus = async (db, id, status) => {
  await db.execute("UPDATE coupons SET status = ? WHERE id = ?", [status, id]);
};

module.exports = { list, find, lockByCode, usage, recordUsage, insert, update, used, remove,
  setStatus };
