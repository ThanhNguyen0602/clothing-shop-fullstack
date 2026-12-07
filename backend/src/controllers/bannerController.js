const fs = require("fs");
const service = require("../services/bannerService");
const v = require("../utils/bannerValidation");
const { parseId } = require("../utils/catalogHelpers");
const origin = require("../utils/publicOrigin");

// Xoa file vua upload neu request loi truoc khi vao service.
const guard = async (req, work) => {
  try {
    return await work();
  } catch (error) {
    const files = Object.values(req.files || {}).flat();
    await Promise.all(files.map((file) => fs.promises.unlink(file.path).catch(() => {})));
    throw error;
  }
};

const listPublic = async (req, res) => {
  res.json({ success: true, data: await service.listPublic() });
};

const listAll = async (req, res) => {
  res.json({ success: true, data: await service.listAll() });
};

const create = async (req, res) => {
  const data = await guard(req, () => v.bannerBody(req.body));
  const banner = await service.create(data, req.files, origin(req));

  res.status(201).json({ success: true, message: "Đã thêm banner", data: banner });
};

const update = async (req, res) => {
  const [id, data] = await guard(req, () => [parseId(req.params.id), v.bannerBody(req.body)]);
  const banner = await service.update(id, data, req.files, origin(req));

  res.json({ success: true, message: "Đã cập nhật banner", data: banner });
};

const setStatus = async (req, res) => {
  const data = await service.setStatus(parseId(req.params.id), v.statusBody(req.body));

  res.json({ success: true, message: data.is_active ? "Đã hiện banner" : "Đã ẩn banner", data });
};

const move = async (req, res) => {
  const data = await service.move(parseId(req.params.id), v.directionBody(req.body));

  res.json({ success: true, message: "Đã đổi thứ tự", data });
};

const remove = async (req, res) => {
  await service.remove(parseId(req.params.id));

  res.json({ success: true, message: "Đã xóa banner" });
};

module.exports = { listPublic, listAll, create, update, setStatus, move, remove };
