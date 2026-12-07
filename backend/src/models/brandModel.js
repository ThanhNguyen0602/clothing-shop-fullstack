const pool = require("../config/database");

const listPublic = async () => {
  const [rows] = await pool.execute(
    `SELECT id, name, description, logo_url FROM brands
     WHERE status = 'ACTIVE' ORDER BY name, id`
  );

  return rows;
};

const find = async (id, db = pool) => {
  const [rows] = await db.execute("SELECT id, status FROM brands WHERE id = ?", [id]);

  return rows[0];
};

// Form san pham cua front-end nhap thuong hieu bang TEN: tim theo ten, chua co thi tao moi.
const findOrCreateByName = async (db, name) => {
  await db.execute(`INSERT INTO brands (name, status) VALUES (?, 'ACTIVE')
    ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`, [name]);
  const [rows] = await db.execute("SELECT id, status FROM brands WHERE name = ?", [name]);

  return rows[0];
};

module.exports = { listPublic, find, findOrCreateByName };
