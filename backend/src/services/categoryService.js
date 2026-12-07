const categories = require("../models/categoryModel");
const { fail } = require("../utils/catalogHelpers");
const { slugify, uniqueValue } = require("../utils/slugify");

const listPublic = () => categories.list();

const listManagement = () => categories.list(true);

const detail = async (id) => {
  const item = await categories.find(id);

  if (!item || item.status !== "ACTIVE") fail(404, "Không tìm thấy danh mục");

  return item;
};

// Slug khong trung (bo qua chinh danh muc dang sua).
const freeSlug = (base, exceptId = null) => uniqueValue(base, async (value) => {
  const found = await categories.findBySlug(value);

  return Boolean(found) && found.id !== exceptId;
}, 150);

// data tu categoryFormBody: truong nao undefined thi lay mac dinh (tao) hoac giu nguyen (sua).
const create = async (data) => {
  const id = await categories.insert({
    name: data.name,
    slug: await freeSlug(data.slug ?? slugify(data.name, 150)),
    description: data.description ?? null,
    image_url: data.image_url ?? null,
    status: data.status ?? "ACTIVE",
    display_order: data.display_order ?? 0
  });

  return categories.find(id);
};

const update = async (id, data) => {
  const current = await categories.find(id);

  if (!current) fail(404, "Không tìm thấy danh mục");

  await categories.update(id, {
    name: data.name,
    slug: data.slug !== undefined ? await freeSlug(data.slug, id)
      : current.slug ?? await freeSlug(slugify(data.name, 150), id),
    description: data.description !== undefined ? data.description : current.description,
    image_url: data.image_url !== undefined ? data.image_url : current.image_url,
    status: data.status ?? current.status,
    display_order: data.display_order ?? current.display_order
  });

  const item = await categories.find(id);
  if (!item) fail(404, "Không tìm thấy danh mục");

  return item;
};

const remove = async (id) => {
  if (!await categories.remove(id)) fail(404, "Không tìm thấy danh mục");
};

module.exports = { listPublic, listManagement, detail, create, update, remove };
