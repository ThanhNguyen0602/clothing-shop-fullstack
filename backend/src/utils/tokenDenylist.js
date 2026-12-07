const { createHash } = require("crypto");
const tokens = require("../models/authTokenModel");

// Danh sach access token da dang xuat, luu trong CSDL (bang auth_tokens, kind = REVOKED)
// nen khoi dong lai server token da logout van bi tu choi. Bo nho dem trong tien trinh
// giup khong phai hoi CSDL voi token vua thu hoi.
const recent = new Map(); // hash -> thoi diem het han (ms)

const hash = (token) => createHash("sha256").update(token).digest("hex");

const revoke = async (token, expSeconds) => {
  const exp = expSeconds || Math.floor(Date.now() / 1000) + 3600;
  const key = hash(token);

  recent.set(key, exp * 1000);
  await tokens.revokeUntil(key, exp);
};

const isRevoked = async (token) => {
  const key = hash(token);
  const cached = recent.get(key);

  if (cached !== undefined) {
    if (cached > Date.now()) return true;
    recent.delete(key);
  }

  return tokens.isRevoked(key);
};

module.exports = { revoke, isRevoked, hash };
