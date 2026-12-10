const { fail } = require("./catalogHelpers");
const v = require("./workflowValidation");
const { validRegister, validPassword } = require("./authValidation");

const ROLES = ["CUSTOMER", "MANAGER", "ADMIN"];
const STATUSES = ["ACTIVE", "LOCKED", "DISABLED"];

const upper = (value) => (typeof value === "string" ? value.trim().toUpperCase() : value);

// Front-end lay ca danh sach (mac dinh 200 tai khoan); role/status chap nhan chu thuong.
const userQuery = (query) => {
  const { page, limit } = v.page(query, ["search", "role", "status"], { limit: 200, max: 200 });
  const read = (key) => {
    if (query[key] === undefined) return undefined;
    if (typeof query[key] !== "string") fail(400, `${key} chỉ được xuất hiện một lần`);

    return query[key];
  };
  const search = (read("search") ?? "").trim();

  if ([...search].length > 100) fail(400, "search tối đa 100 ký tự");

  const role = upper(read("role") || undefined);
  const status = upper(read("status") || undefined);

  if (role !== undefined) v.choice(role, ROLES);
  if (status !== undefined) v.choice(status, STATUSES);

  return { page, limit, search, role, status };
};

// { role: 'customer' | 'manager' | 'admin' } (khong phan biet hoa thuong).
const roleBody = (body) => {
  v.object(body, ["role"]);

  return v.choice(upper(body.role), ROLES);
};

// Front-end gui { is_active: true | false }; API cu gui { status: 'ACTIVE' | 'LOCKED' | 'DISABLED' }.
const statusBody = (body) => {
  v.object(body, ["status", "is_active"], []);

  if (body.is_active !== undefined) {
    if (typeof body.is_active !== "boolean") fail(400, "is_active phải là true hoặc false");

    return body.is_active ? "ACTIVE" : "LOCKED";
  }

  return v.choice(upper(body.status), STATUSES);
};

// Tao tai khoan noi bo: cung quy tac du lieu voi dang ky. Front-end gui
// { name, email, phone, password } toi /admin/users/manager (fixedRole = MANAGER).
const staffBody = (body, fixedRole = null) => {
  v.object(body, ["name", "full_name", "email", "phone", "password", "role"],
    ["email", "password"]);

  const account = { full_name: body.full_name ?? body.name, email: body.email,
    phone: body.phone, password: body.password };

  if (!validRegister(account)) {
    fail(400, "Kiểm tra họ tên, email, điện thoại (10–15 số) và mật khẩu (tối thiểu 8 ký tự)");
  }

  return { full_name: account.full_name.trim(), email: account.email.trim().toLowerCase(),
    phone: account.phone.trim(), password: account.password,
    role: fixedRole ?? v.choice(upper(body.role), ["MANAGER", "ADMIN"]) };
};

const SETTING_KEYS = ["shop_name", "contact_email", "contact_phone", "shop_address",
  "shipping_note", "return_policy", "maintenance_mode", "maintenance_message",
  "shipping_fee", "free_shipping_threshold", "payment_cod_enabled", "payment_online_enabled"];
const MONEY_KEYS = ["shipping_fee", "free_shipping_threshold"];
const SWITCH_KEYS = ["maintenance_mode", "payment_cod_enabled", "payment_online_enabled"];

const settingsBody = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body) || !Object.keys(body).length ||
      Object.keys(body).some((key) => !SETTING_KEYS.includes(key))) {
    fail(400, "Chỉ nhận các khóa cấu hình đã công bố");
  }

  return Object.fromEntries(Object.entries(body).map(([key, value]) => {
    if (typeof value !== "string" || [...value].length > 2000) {
      fail(400, `${key} phải là chuỗi tối đa 2000 ký tự`);
    }

    if (SWITCH_KEYS.includes(key) && !["true", "false"].includes(value)) {
      fail(400, `${key} phải là "true" hoặc "false"`);
    }

    if (MONEY_KEYS.includes(key) &&
        (!/^\d{1,9}$/.test(value.trim()) || Number(value) > 100000000)) {
      fail(400, `${key} phải là số tiền nguyên từ 0 đến 100.000.000`);
    }

    return [key, value.trim()];
  }));
};

// { password, confirm? }: mat khau moi Admin dat cho tai khoan.
const passwordBody = (body) => {
  v.object(body, ["password", "confirm"], ["password"]);

  if (!validPassword(body.password)) fail(400, "Mật khẩu tối thiểu 8 ký tự, tối đa 72 byte");

  if (body.confirm !== undefined && body.confirm !== body.password) {
    fail(400, "Mật khẩu xác nhận không khớp");
  }

  return body.password;
};

const AUDIT_ACTIONS = ["CREATE_USER", "CHANGE_ROLE", "LOCK_USER", "UNLOCK_USER",
  "RESET_PASSWORD", "UPDATE_SETTINGS", "CREATE_COUPON", "UPDATE_COUPON", "DELETE_COUPON"];

const auditQuery = (query) => {
  const { page, limit } = v.page(query, ["action"], { limit: 50, max: 200 });
  const action = query.action ? v.choice(upper(String(query.action)), AUDIT_ACTIONS) : undefined;

  return { page, limit, action };
};

module.exports = { userQuery, roleBody, statusBody, staffBody, settingsBody, passwordBody,
  auditQuery, SETTING_KEYS };
