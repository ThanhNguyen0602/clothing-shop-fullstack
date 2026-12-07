const pool = require("../config/database");

const columns = `id, title, subtitle, badge_text, badge_color, button_text, link_url,
  text_position, text_theme, image_desktop, image_mobile, is_active, starts_at, ends_at,
  display_order, created_at, updated_at`;

const list = async (db = pool, activeOnly = false) => {
  const [rows] = await db.execute(`SELECT ${columns} FROM banners
    ${activeOnly ? "WHERE is_active = TRUE" : ""} ORDER BY display_order, id`);

  return rows;
};

const find = async (db, id, lock = false) => {
  const [rows] = await db.execute(`SELECT ${columns} FROM banners WHERE id = ?
    ${lock ? "FOR UPDATE" : ""}`, [id]);

  return rows[0];
};

const values = (data) => [data.title, data.subtitle, data.badge_text, data.badge_color,
  data.button_text, data.link_url, data.text_position, data.text_theme, data.is_active,
  data.starts_at, data.ends_at];

const insert = async (db, data, images) => {
  const [orders] = await db.execute(
    "SELECT COALESCE(MAX(display_order), -1) + 1 AS next FROM banners FOR UPDATE");
  const [result] = await db.execute(`INSERT INTO banners
    (title, subtitle, badge_text, badge_color, button_text, link_url, text_position,
     text_theme, is_active, starts_at, ends_at, image_desktop, image_mobile, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [...values(data), images.image_desktop, images.image_mobile ?? null, Number(orders[0].next)]);

  return result.insertId;
};

const update = async (db, id, data, images) => {
  await db.execute(`UPDATE banners SET title = ?, subtitle = ?, badge_text = ?,
    badge_color = ?, button_text = ?, link_url = ?, text_position = ?, text_theme = ?,
    is_active = ?, starts_at = ?, ends_at = ?, image_desktop = ?, image_mobile = ?
    WHERE id = ?`, [...values(data), images.image_desktop, images.image_mobile ?? null, id]);
};

const setActive = async (db, id, active) => {
  await db.execute("UPDATE banners SET is_active = ? WHERE id = ?", [active, id]);
};

const setOrder = async (db, id, order) => {
  await db.execute("UPDATE banners SET display_order = ? WHERE id = ?", [order, id]);
};

const remove = async (db, id) => {
  await db.execute("DELETE FROM banners WHERE id = ?", [id]);
};

// Khoa toan bang theo thu tu de doi cho hai banner lien ke an toan.
const lockAll = async (db) => {
  const [rows] = await db.execute(`SELECT id, display_order FROM banners
    ORDER BY display_order, id FOR UPDATE`);

  return rows;
};

module.exports = { list, find, insert, update, setActive, setOrder, remove, lockAll };
