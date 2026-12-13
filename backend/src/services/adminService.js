const bcrypt = require("bcrypt");
const model = require("../models/adminModel");
const withTransaction = require("../utils/withTransaction");
const { fail } = require("../utils/catalogHelpers");
const { SETTING_KEYS } = require("../utils/adminValidation");
const tokens = require("../models/authTokenModel");
const { resetMaintenanceCache } = require("../middlewares/maintenance");

const DEFAULT_SETTINGS = {
  shop_name: "TV Studio", contact_email: "", contact_phone: "", shop_address: "",
  shipping_note: "Phí giao hàng tính theo phương thức vận chuyển khi đặt hàng.",
  return_policy: "Liên hệ cửa hàng để được xác nhận điều kiện đổi trả.",
  maintenance_mode: "false",
  maintenance_message: "Cửa hàng đang bảo trì, vui lòng quay lại sau.",
  shipping_fee: "30000",
  free_shipping_threshold: "500000"
};

const PAYMENT_KEYS = { payment_cod_enabled: "COD", payment_online_enabled: "SIMULATED" };

// Gop cai dat luu trong system_settings voi trang thai bat/tat cua payment_methods.
const readSettings = async (db) => {
  const rows = await model.listSettings(db);
  const stored = Object.fromEntries(rows
    .filter((row) => SETTING_KEYS.includes(row.setting_key) && !PAYMENT_KEYS[row.setting_key])
    .map((row) => [row.setting_key, row.setting_value ?? ""]));
  const switches = await model.paymentSwitches(db);

  return { ...DEFAULT_SETTINGS, ...stored,
    payment_cod_enabled: String(switches.COD ?? false),
    payment_online_enabled: String(switches.SIMULATED ?? false) };
};

const listUsers = (query) => withTransaction((db) => model.listUsers(db, query));

const userDetail = (id) => withTransaction(async (db) => {
  const user = await model.userDetail(db, id);

  if (!user) fail(404, "Không tìm thấy tài khoản");

  return user;
});

// Admin khong tu doi vai tro/trang thai cua chinh minh de tranh tu khoa quyen quan tri.
const target = async (db, id, actor) => {
  const user = await model.lockUser(db, id);

  if (!user) fail(404, "Không tìm thấy tài khoản");

  if (user.id === actor.id) fail(409, "Không thể tự thay đổi vai trò hoặc trạng thái của mình");

  return user;
};

const changeRole = (id, role, actor) => withTransaction(async (db) => {
  const user = await target(db, id, actor);

  if (user.role === role) return user;

  await model.setRole(db, id, role);
  await model.audit(db, actor, "CHANGE_ROLE", "USER", id, { role: user.role }, { role });

  return model.lockUser(db, id);
});

// LOCKED/DISABLED co hieu luc ngay o request ke tiep vi requireAuth doc lai trang thai tu CSDL.
const changeStatus = (id, status, actor) => withTransaction(async (db) => {
  const user = await target(db, id, actor);

  if (user.status === status) return user;

  await model.setStatus(db, id, status);
  await model.audit(db, actor, status === "ACTIVE" ? "UNLOCK_USER" : "LOCK_USER", "USER", id,
    { status: user.status }, { status });

  return model.lockUser(db, id);
});

const createStaff = async (data, actor) => {
  const hash = await bcrypt.hash(data.password, 12);

  return withTransaction(async (db) => {
    const id = await model.insertUser(db, data, hash);

    await model.audit(db, actor, "CREATE_USER", "USER", id, null,
      { email: data.email, role: data.role });

    return model.lockUser(db, id);
  });
};

const settings = () => withTransaction(readSettings);

const saveSettings = async (values, actor) => {
  const saved = await withTransaction((db) => writeSettings(db, values, actor));

  // Reset sau khi commit: request chen vao luc nay chac chan doc duoc gia tri moi.
  resetMaintenanceCache();

  return saved;
};

const writeSettings = async (db, values, actor) => {
  const switches = await model.paymentSwitches(db);
  const next = { COD: switches.COD, SIMULATED: switches.SIMULATED };

  for (const [key, code] of Object.entries(PAYMENT_KEYS)) {
    if (values[key] !== undefined) next[code] = values[key] === "true";
  }

  if (!next.COD && !next.SIMULATED) fail(400, "Phải bật ít nhất một phương thức thanh toán");

  for (const [key, value] of Object.entries(values)) {
    if (PAYMENT_KEYS[key]) await model.setPaymentStatus(db, PAYMENT_KEYS[key], value === "true");
    else await model.upsertSetting(db, key, value);
  }

  await model.audit(db, actor, "UPDATE_SETTINGS", "SYSTEM_SETTINGS", null, null, values);

  return readSettings(db);
};

// Admin dat lai mat khau cho tai khoan khac; moi phien dang nhap (refresh token) cua ho bi huy.
const resetPassword = async (id, password, actor) => {
  const hash = await bcrypt.hash(password, 12);

  await withTransaction(async (db) => {
    const user = await model.lockUser(db, id);

    if (!user) fail(404, "Không tìm thấy tài khoản");

    if (user.id === actor.id) fail(409, "Hãy dùng chức năng Đổi mật khẩu cho tài khoản của bạn");

    await model.setPassword(db, id, hash);
    await model.audit(db, actor, "RESET_PASSWORD", "USER", id, null, null);
  });
  await tokens.revokeAllFor(id);
};

const auditLogs = (query) => withTransaction((db) => model.listAudit(db, query));

module.exports = { listUsers, userDetail, changeRole, changeStatus, createStaff, settings, saveSettings,
  resetPassword, auditLogs,
  DEFAULT_SETTINGS };
