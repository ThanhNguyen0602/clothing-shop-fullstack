const limitClause = require("../utils/limitClause");

const escapeLike = (value) => value.replace(/[!%_]/g, (char) => `!${char}`);

const listUsers = async (db, query) => {
  const conditions = ["1 = 1"];
  const params = [];

  if (query.search) {
    const pattern = `%${escapeLike(query.search)}%`;
    conditions.push("(u.email LIKE ? ESCAPE '!' OR u.full_name LIKE ? ESCAPE '!')");
    params.push(pattern, pattern);
  }

  if (query.role) {
    conditions.push("r.name = ?");
    params.push(query.role);
  }

  if (query.status) {
    conditions.push("u.status = ?");
    params.push(query.status);
  }

  const [rows] = await db.execute(
    `SELECT u.id, u.full_name, u.email, u.phone, u.status, r.name AS role, u.created_at
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE ${conditions.join(" AND ")} ORDER BY u.id DESC ${limitClause(query.limit + 1, (query.page - 1) * query.limit)}`,
    params);

  return { items: rows.slice(0, query.limit),
    pagination: { page: query.page, limit: query.limit, has_next: rows.length > query.limit } };
};

const lockUser = async (db, id) => {
  const [rows] = await db.execute(
    `SELECT u.id, u.full_name, u.email, u.phone, u.status, r.name AS role
     FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ? FOR UPDATE`, [id]);

  return rows[0];
};

const roleId = async (db, name) => {
  const [rows] = await db.execute("SELECT id FROM roles WHERE name = ?", [name]);

  if (!rows[0]) throw new Error(`Missing ${name} role`);

  return rows[0].id;
};

const setRole = async (db, id, role) => {
  await db.execute("UPDATE users SET role_id = ? WHERE id = ?", [await roleId(db, role), id]);
};

const setStatus = async (db, id, status) => {
  await db.execute("UPDATE users SET status = ? WHERE id = ?", [status, id]);
};

const insertUser = async (db, data, hash) => {
  const [result] = await db.execute(
    `INSERT INTO users (role_id, full_name, email, phone, password_hash, status)
     VALUES (?, ?, ?, ?, ?, 'ACTIVE')`,
    [await roleId(db, data.role), data.full_name, data.email, data.phone, hash]);

  return result.insertId;
};

const audit = async (db, actor, action, entity, id, oldValues, newValues) => {
  await db.execute(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values,
       new_values, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [actor.id, action, entity, id, oldValues === null ? null : JSON.stringify(oldValues),
      newValues === null ? null : JSON.stringify(newValues), actor.ip ?? null]);
};

const listSettings = async (db) => {
  const [rows] = await db.execute("SELECT setting_key, setting_value FROM system_settings");

  return rows;
};

const upsertSetting = async (db, key, value) => {
  await db.execute(
    `INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = ?`, [key, value, value]);
};

const setPassword = async (db, id, hash) => {
  await db.execute("UPDATE users SET password_hash = ? WHERE id = ?", [hash, id]);
};

// Nhat ky he thong cho trang Admin: moi nhat truoc, loc theo hanh dong.
const listAudit = async (db, { page, limit, action }) => {
  const params = [];
  let where = "";

  if (action) { where = "WHERE a.action = ?"; params.push(action); }

  const [rows] = await db.execute(`SELECT a.id, a.action, a.entity_type, a.entity_id,
    a.old_values, a.new_values, a.ip_address, a.created_at, u.full_name AS actor_name,
    u.email AS actor_email
    FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ${where}
    ORDER BY a.id DESC ${limitClause(limit + 1, (page - 1) * limit)}`,
    params);

  return { items: rows.slice(0, limit), pagination: { page, limit, has_next: rows.length > limit } };
};

// Buoi 15: ho so quan ly 1 tai khoan, kem so lieu don hang (khong tra mat khau, token).
const userDetail = async (db, id) => {
  const [rows] = await db.execute(
    `SELECT u.id, u.full_name, u.email, u.phone, u.avatar, u.status, r.name AS role,
       u.created_at, u.updated_at,
       (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS order_count,
       (SELECT COALESCE(SUM(o.total_amount), 0) FROM orders o
         WHERE o.user_id = u.id AND o.payment_status = 'PAID') AS paid_total,
       (SELECT MAX(o.created_at) FROM orders o WHERE o.user_id = u.id) AS last_order_at,
       (SELECT COUNT(*) FROM reviews rv WHERE rv.user_id = u.id) AS review_count
     FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?`, [id]);

  return rows[0];
};

// Bat/tat phuong thuc thanh toan: nguon du lieu la bang payment_methods (Checkout doc bang nay).
const paymentSwitches = async (db) => {
  const [rows] = await db.execute(`SELECT code, status FROM payment_methods
    WHERE code IN ('COD', 'SIMULATED')`);

  return Object.fromEntries(rows.map((row) => [row.code, row.status === "ACTIVE"]));
};

const setPaymentStatus = async (db, code, active) => {
  await db.execute("UPDATE payment_methods SET status = ? WHERE code = ?",
    [active ? "ACTIVE" : "INACTIVE", code]);
};

module.exports = { paymentSwitches, setPaymentStatus, listUsers, userDetail, lockUser, setRole, setStatus, insertUser, audit, setPassword, listAudit,
  listSettings, upsertSetting };
