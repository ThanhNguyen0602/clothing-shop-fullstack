const fs = require("fs");
const path = require("path");
const model = require("../models/bannerModel");
const withTransaction = require("../utils/withTransaction");
const { fail } = require("../utils/catalogHelpers");
const { bannerDir } = require("../middlewares/upload");
const { realImage } = require("./productImageService");

const unlinkQuietly = (file) => fs.promises.unlink(file).catch(() => {});

// Chi xoa file trong thu muc uploads/banners cua du an.
const removeStoredFile = async (url) => {
  const marker = "/uploads/banners/";
  const index = url ? url.indexOf(marker) : -1;

  if (index !== -1) await unlinkQuietly(path.join(bannerDir, path.basename(url.slice(index))));
};

// is_visible: dang bat va dang trong khung gio hien thi (neu co).
const present = (row, now = new Date()) => ({
  ...row,
  is_active: Boolean(row.is_active),
  is_visible: Boolean(row.is_active) &&
    (!row.starts_at || new Date(row.starts_at) <= now) &&
    (!row.ends_at || new Date(row.ends_at) > now)
});

const listPublic = async () => (await model.list(undefined, true))
  .map((row) => present(row)).filter((row) => row.is_visible);

const listAll = async () => (await model.list()).map((row) => present(row));

const uploadedFiles = (files = {}) => ({
  image_desktop: files.image_desktop?.[0] ?? null,
  image_mobile: files.image_mobile?.[0] ?? null
});

const cleanup = async (files) => {
  for (const file of Object.values(uploadedFiles(files))) {
    if (file) await unlinkQuietly(file.path);
  }
};

// Kiem tra noi dung file that su la anh (khong chi dua vao MIME client gui).
const checkFiles = async (files) => {
  for (const file of Object.values(uploadedFiles(files))) {
    if (file && !await realImage(file.path)) fail(400, "Nội dung file không phải ảnh hợp lệ");
  }
};

// Duong dan tuong doi; front-end (imageSrc) tu ghep domain backend.
const urlOf = (file) => (file ? `/uploads/banners/${file.filename}` : null);

const create = async (data, files) => {
  try {
    const uploaded = uploadedFiles(files);

    if (!uploaded.image_desktop) fail(400, "Vui lòng chọn ảnh desktop");

    await checkFiles(files);

    return await withTransaction(async (db) => {
      const id = await model.insert(db, data, {
        image_desktop: urlOf(uploaded.image_desktop),
        image_mobile: urlOf(uploaded.image_mobile)
      });

      return present(await model.find(db, id));
    });
  } catch (error) {
    await cleanup(files);
    throw error;
  }
};

// Anh moi (neu co) thay anh cu; anh cu chi bi xoa sau khi luu thanh cong.
const update = async (id, data, files) => {
  let replaced = [];
  let result;

  try {
    await checkFiles(files);

    result = await withTransaction(async (db) => {
      const current = await model.find(db, id, true);

      if (!current) fail(404, "Không tìm thấy banner");

      const uploaded = uploadedFiles(files);
      const images = {
        image_desktop: urlOf(uploaded.image_desktop) ?? current.image_desktop,
        image_mobile: urlOf(uploaded.image_mobile) ?? current.image_mobile
      };

      replaced = ["image_desktop", "image_mobile"]
        .filter((key) => uploaded[key] && current[key]).map((key) => current[key]);

      await model.update(db, id, data, images);

      return present(await model.find(db, id));
    });
  } catch (error) {
    await cleanup(files);
    throw error;
  }

  for (const url of replaced) await removeStoredFile(url);

  return result;
};

const setStatus = (id, active) => withTransaction(async (db) => {
  if (!await model.find(db, id, true)) fail(404, "Không tìm thấy banner");

  await model.setActive(db, id, active);

  return present(await model.find(db, id));
});

// Doi cho voi banner lien ke; danh lai thu tu 0..n-1 de khong bi trung display_order.
const move = (id, direction) => withTransaction(async (db) => {
  const rows = await model.lockAll(db);
  const index = rows.findIndex((row) => row.id === id);

  if (index === -1) fail(404, "Không tìm thấy banner");

  const target = direction === "up" ? index - 1 : index + 1;

  if (target >= 0 && target < rows.length) {
    [rows[index], rows[target]] = [rows[target], rows[index]];
  }

  for (const [order, row] of rows.entries()) {
    if (row.display_order !== order) await model.setOrder(db, row.id, order);
  }

  return (await model.list(db)).map((row) => present(row));
});

const remove = async (id) => {
  const removed = await withTransaction(async (db) => {
    const current = await model.find(db, id, true);

    if (!current) fail(404, "Không tìm thấy banner");

    await model.remove(db, id);

    return current;
  });

  await removeStoredFile(removed.image_desktop);
  await removeStoredFile(removed.image_mobile);
};

module.exports = { listPublic, listAll, create, update, setStatus, move, remove };
