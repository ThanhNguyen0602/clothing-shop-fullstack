const service = require("../services/adminService");
const v = require("../utils/adminValidation");
const { parseId } = require("../utils/catalogHelpers");
const present = require("../utils/presenters");

const actor = (req) => ({ id: req.user.id, ip: req.ip });

// Front-end (ManageUsers) doc data la MANG tai khoan { id, name, email, role, is_active }.
const listUsers = async (req, res) => {
  const result = await service.listUsers(v.userQuery(req.query));

  res.json({ success: true, data: result.items.map(present.user),
    pagination: result.pagination });
};

const userDetail = async (req, res) => {
  const row = await service.userDetail(parseId(req.params.id));

  res.json({ success: true, data: { ...present.user(row), updated_at: row.updated_at,
    order_count: Number(row.order_count), paid_total: row.paid_total,
    last_order_at: row.last_order_at, review_count: Number(row.review_count) } });
};

const changeRole = async (req, res) => {
  const data = await service.changeRole(parseId(req.params.id), v.roleBody(req.body), actor(req));

  res.json({ success: true, message: "Đã đổi vai trò", data: present.user(data) });
};

const changeStatus = async (req, res) => {
  const data = await service.changeStatus(parseId(req.params.id), v.statusBody(req.body),
    actor(req));

  res.json({ success: true, message: "Đã cập nhật trạng thái", data: present.user(data) });
};

const createStaff = async (req, res) => {
  const data = await service.createStaff(v.staffBody(req.body), actor(req));

  res.status(201).json({ success: true, message: "Đã tạo tài khoản", data: present.user(data) });
};

// POST /admin/users/manager: luon tao vai tro MANAGER.
const createManager = async (req, res) => {
  const data = await service.createStaff(v.staffBody(req.body, "MANAGER"), actor(req));

  res.status(201).json({ success: true, message: "Đã tạo tài khoản Manager",
    data: present.user(data) });
};

const settings = async (req, res) => {
  res.json({ success: true, data: await service.settings() });
};

const saveSettings = async (req, res) => {
  const data = await service.saveSettings(v.settingsBody(req.body), actor(req));

  res.json({ success: true, message: "Đã lưu cài đặt", data });
};

const resetPassword = async (req, res) => {
  await service.resetPassword(parseId(req.params.id), v.passwordBody(req.body), actor(req));

  res.json({ success: true, message: "Đã đặt lại mật khẩu" });
};

const auditLogs = async (req, res) => {
  const result = await service.auditLogs(v.auditQuery(req.query));

  res.json({ success: true, data: result.items, pagination: result.pagination });
};

module.exports = { listUsers, userDetail, changeRole, changeStatus, createStaff, createManager,
  resetPassword, auditLogs,
  settings, saveSettings };
