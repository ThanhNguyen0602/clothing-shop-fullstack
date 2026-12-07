const isObject = (v) => v !== null &&
  typeof v === "object" && !Array.isArray(v);

const onlyKeys = (v, keys) => isObject(v) &&
  Object.keys(v).every((key) => keys.includes(key));

const validName = (v) => typeof v === "string" &&
  v.trim().length > 0 && v.trim().length <= 100;

const validEmail = (v) => typeof v === "string" &&
  v.trim().length <= 255 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

const validPhone = (v) => typeof v === "string" &&
  /^\+?[0-9]{10,15}$/.test(v.trim());

const validPassword = (v) => typeof v === "string" &&
  v.length >= 8 && Buffer.byteLength(v, "utf8") <= 72;

const validRegister = (b) =>
  onlyKeys(b, ["full_name", "email", "phone", "password"]) &&
  validName(b.full_name) && validEmail(b.email) &&
  validPhone(b.phone) && validPassword(b.password);

const validLogin = (b) => onlyKeys(b, ["email", "password"]) &&
  validEmail(b.email) && validPassword(b.password);

const validProfile = (b) => onlyKeys(b, ["full_name", "phone"]) &&
  validName(b.full_name) &&
  (b.phone === null || validPhone(b.phone));

const validPasswordChange = (b) =>
  onlyKeys(b, ["current_password", "new_password"]) &&
  validPassword(b.current_password) && validPassword(b.new_password) &&
  b.current_password !== b.new_password;

// Front-end gui ten truong kieu khac (name, confirm, currentPassword...):
// doi ve ten chuan truoc khi kiem tra. Tra null neu body co truong la.
const pick = (body, allowed) => (onlyKeys(body, allowed) ? body : null);

const registerInput = (body) => {
  const b = pick(body, ["name", "full_name", "email", "phone", "password", "confirm"]);

  if (!b) return null;

  if (b.confirm !== undefined && b.confirm !== b.password) return { mismatch: true };

  return { full_name: b.full_name ?? b.name, email: b.email,
    phone: b.phone, password: b.password };
};

const profileInput = (body) => {
  const b = pick(body, ["name", "full_name", "phone"]);

  if (!b) return null;

  const phone = typeof b.phone === "string" && !b.phone.trim() ? null : b.phone ?? null;

  return { full_name: b.full_name ?? b.name, phone };
};

const passwordInput = (body) => {
  const b = pick(body, ["current_password", "new_password", "currentPassword",
    "newPassword", "confirm"]);

  if (!b) return null;

  const next = b.new_password ?? b.newPassword;

  if (b.confirm !== undefined && b.confirm !== next) return null;

  return { current_password: b.current_password ?? b.currentPassword,
    new_password: next };
};

// Dat lai mat khau: { token, password, confirm }.
const resetInput = (body) => {
  const b = pick(body, ["token", "password", "confirm"]);

  if (!b || typeof b.token !== "string" || !/^[a-f0-9]{64}$/.test(b.token) ||
      !validPassword(b.password) || b.confirm !== b.password) return null;

  return { token: b.token, password: b.password };
};

module.exports = { validRegister, validLogin, validProfile, validPasswordChange, validEmail,
  validPassword, registerInput, profileInput, passwordInput, resetInput };
