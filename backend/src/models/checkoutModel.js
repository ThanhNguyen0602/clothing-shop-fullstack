const pool = require("../config/database");

const listShipping = async () => {
  const [rows] = await pool.execute(`SELECT id, name, base_fee, estimated_days
    FROM shipping_methods WHERE status = 'ACTIVE' ORDER BY id`);

  return rows;
};

const listPayments = async () => {
  const [rows] = await pool.execute(`SELECT code, name FROM payment_methods
    WHERE code IN ('COD', 'SIMULATED') AND status = 'ACTIVE'`);

  return rows;
};

const lockShipping = async (db, id) => {
  const [rows] = await db.execute(`SELECT base_fee FROM shipping_methods
    WHERE id = ? AND status = 'ACTIVE' FOR UPDATE`, [id]);

  return rows[0];
};

// Phuong thuc van chuyen mac dinh (dau tien con ACTIVE) khi front-end khong gui shipping_method_id.
const defaultShipping = async (db) => {
  const [rows] = await db.execute(`SELECT id, base_fee FROM shipping_methods
    WHERE status = 'ACTIVE' ORDER BY id LIMIT 1 FOR UPDATE`);

  return rows[0];
};

const lockPayment = async (db, code) => {
  const [rows] = await db.execute(`SELECT id FROM payment_methods
    WHERE code = ? AND status = 'ACTIVE' FOR UPDATE`, [code]);

  return rows[0];
};

// Cau hinh phi giao hang do Admin luu (doc trong transaction dat hang).
const shippingSettings = async (db) => {
  const [rows] = await db.execute(`SELECT setting_key, setting_value FROM system_settings
    WHERE setting_key IN ('shipping_fee', 'free_shipping_threshold')`);

  return Object.fromEntries(rows.map((row) => [row.setting_key, row.setting_value]));
};

module.exports = { shippingSettings, listShipping, listPayments, lockShipping, defaultShipping, lockPayment };
