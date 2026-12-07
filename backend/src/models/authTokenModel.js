const pool = require("../config/database");

// Bang auth_tokens chi luu SHA-256 cua token, khong luu token goc.
// kind: REFRESH (dang nhap lai), RESET (dat lai mat khau), REVOKED (access token da logout).

const insert = async (userId, kind, hash, seconds) => {
  await pool.execute(
    `INSERT INTO auth_tokens (user_id, kind, token_hash, expires_at)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))`,
    [userId, kind, hash, String(seconds)]);
};

const revokeUntil = async (hash, expSeconds) => {
  await pool.execute(
    `INSERT IGNORE INTO auth_tokens (user_id, kind, token_hash, expires_at)
     VALUES (NULL, 'REVOKED', ?, FROM_UNIXTIME(?))`, [hash, String(expSeconds)]);
};

const isRevoked = async (hash) => {
  const [rows] = await pool.execute(
    `SELECT 1 FROM auth_tokens WHERE token_hash = ? AND kind = 'REVOKED'
     AND expires_at > NOW() LIMIT 1`, [hash]);

  return rows.length > 0;
};

// Dung mot lan: danh dau used_at trong cung cau lenh nen hai request dong thoi chi mot cai thanh cong.
const consume = async (hash, kind) => {
  const [rows] = await pool.execute(
    `SELECT id, user_id FROM auth_tokens WHERE token_hash = ? AND kind = ?
     AND used_at IS NULL AND expires_at > NOW()`, [hash, kind]);

  if (!rows[0]) return null;

  const [result] = await pool.execute(
    "UPDATE auth_tokens SET used_at = NOW() WHERE id = ? AND used_at IS NULL", [rows[0].id]);

  return result.affectedRows === 1 ? rows[0].user_id : null;
};

// Doi mat khau / dat lai mat khau: huy moi refresh token va reset token con hieu luc cua user.
const revokeAllFor = async (userId) => {
  await pool.execute(
    `UPDATE auth_tokens SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL
     AND kind IN ('REFRESH', 'RESET')`, [userId]);
};

const prune = async () => {
  await pool.execute("DELETE FROM auth_tokens WHERE expires_at < NOW() - INTERVAL 1 DAY");
};

module.exports = { insert, revokeUntil, isRevoked, consume, revokeAllFor, prune };
