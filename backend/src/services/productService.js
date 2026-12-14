const categories = require("../models/categoryModel");
const brands = require("../models/brandModel");
const products = require("../models/productModel");
const variants = require("../models/variantModel");
const images = require("../models/productImageModel");
const admin = require("../models/adminModel");
const fs = require("fs");
const imageService = require("./productImageService");
const { removeUnusedFiles } = imageService;
const withTransaction = require("../utils/withTransaction");
const { fail } = require("../utils/catalogHelpers");
const { slugify, uniqueValue } = require("../utils/slugify");

const listPublic = () => products.list();

const listManagement = () => products.list(true);

const detail = async (id, management = false) => {
  const item = await products.find(id, management);

  if (!item) fail(404, "Không tìm thấy sản phẩm");

  return item;
};

const saveInTransaction = (data, id) => withTransaction(async (db) => {
  if (id !== null && !await products.lock(id, db)) {
    fail(404, "Không tìm thấy sản phẩm");
  }

  if (!await categories.find(data.category_id, db)) {
    fail(400, "Danh mục không tồn tại");
  }

  if (data.brand_id !== null && data.brand_id !== undefined) {
    const brand = await brands.find(data.brand_id, db);

    if (!brand || brand.status !== "ACTIVE") {
      fail(400, "Thương hiệu không tồn tại hoặc không hoạt động");
    }
  }

  const oldImages = id === null ? [] : await images.list(db, id);
  const productId = id ?? await products.insert(data, db);

  if (id !== null) await products.update(id, data, db);

  await products.replaceImages(productId, data.images, db);
  // San pham co bien the: stock_quantity trong body bi thay bang tong ton kho bien the.
  await variants.syncProductStock(db, productId);

  const removedUrls = oldImages.map((item) => item.image_url)
    .filter((url) => !data.images.includes(url));

  return { item: await products.find(productId, true, db), removedUrls };
});

const save = async (data, id = null) => {
  const { item, removedUrls } = await saveInTransaction(data, id);

  // Chi xoa file sau khi commit; loi don file khong lam hong ket qua da luu.
  await removeUnusedFiles(removedUrls);

  return item;
};

const ownVariant = async (db, productId, variantId) => {
  if (!await products.lock(productId, db)) fail(404, "Không tìm thấy sản phẩm");

  if (variantId === null) return null;

  const variant = await variants.lock(db, variantId);

  if (!variant || variant.product_id !== productId) fail(404, "Không tìm thấy biến thể");

  return variant;
};

const addVariant = (productId, data) => withTransaction(async (db) => {
  await ownVariant(db, productId, null);
  await variants.insert(db, productId, data);
  await variants.syncProductStock(db, productId);

  return products.find(productId, true, db);
});

const updateVariant = (productId, variantId, data) => withTransaction(async (db) => {
  await ownVariant(db, productId, variantId);
  await variants.update(db, variantId, data);
  await variants.syncProductStock(db, productId);

  return products.find(productId, true, db);
});

// Bien the da nam trong gio/don bi khoa ngoai chan xoa (409); chuyen INACTIVE thay the.
const removeVariant = (productId, variantId) => withTransaction(async (db) => {
  await ownVariant(db, productId, variantId);
  await variants.remove(db, variantId);
  await variants.syncProductStock(db, productId);

  return products.find(productId, true, db);
});

const changeStatus = async (id, value) => withTransaction(async (db) => {
  if (!await products.lock(id, db)) fail(404, "Không tìm thấy sản phẩm");

  await products.setStatus(id, value, db);

  return products.find(id, true, db);
});

// Luu tu form front-end (productFormBody). Tao moi thi server tu sinh slug + SKU tu ten.
// file: anh tai len kem form (neu co) -> them vao bo suu tap va dat lam anh chinh.
const saveForm = async (data, id = null, file = null) => {
  // Kiem tra chu ky file TRUOC khi ghi CSDL: file doi duoi (.txt -> .jpg) bi tu choi ngay,
  // khong de lai san pham da tao khien Manager bam luu lai va sinh ban trung (slug -2).
  if (file && !await imageService.realImage(file.path)) {
    await fs.promises.unlink(file.path).catch(() => {});
    fail(400, "Nội dung file không phải ảnh hợp lệ");
  }

  let productId;

  try {
    productId = await withTransaction(async (db) => {
      if (id !== null && !await products.lock(id, db)) fail(404, "Không tìm thấy sản phẩm");

      if (!await categories.find(data.category_id, db)) fail(400, "Danh mục không tồn tại");

      const brand = data.brand ? await brands.findOrCreateByName(db, data.brand) : null;

      if (brand && brand.status !== "ACTIVE") fail(400, "Thương hiệu đang ngừng hoạt động");

      const { brand: brandName, ...rest } = data;
      const info = { ...rest, brand_id: brand?.id ?? null };

      if (id !== null) {
        await products.updateInfo(id, info, db);
        // San pham co bien the: ton kho = tong ton kho bien the.
        await variants.syncProductStock(db, id);

        return id;
      }

      const slug = await uniqueValue(slugify(data.name, 255),
        (value) => products.identityTaken(db, "slug", value), 255);
      const sku = await uniqueValue(`TV-${slugify(data.name, 40).toUpperCase()}`,
        (value) => products.identityTaken(db, "sku", value), 50);

      return products.insertInfo({ ...info, slug, sku }, db);
    });
  } catch (error) {
    if (file) await fs.promises.unlink(file.path).catch(() => {});
    throw error;
  }

  if (file) {
    const item = await imageService.add(productId, file);
    const newest = item.images.reduce((a, b) => (a.id > b.id ? a : b));

    if (!newest.is_primary) await imageService.setPrimary(productId, newest.id);
  }

  return products.find(productId, true);
};

// Nhap them hang (dashboard). Khoa san pham truoc roi moi den bien the (cung thu tu dat hang).
// San pham co bien the: cong vao bien the ACTIVE roi dong bo tong ton kho san pham.
const restock = (productId, { quantity, variant_id: variantId }, actor) =>
  withTransaction(async (db) => {
    const [product] = await db.execute(
      "SELECT id, sku, stock_quantity FROM products WHERE id = ? FOR UPDATE", [productId]);

    if (!product[0]) fail(404, "Không tìm thấy sản phẩm");

    const all = await variants.listByProduct(db, productId);
    let target = null;

    if (all.length) {
      if (variantId === null) fail(400, "Sản phẩm có biến thể: hãy chọn biến thể cần nhập");

      target = await variants.lock(db, variantId);

      if (!target || target.product_id !== productId) fail(404, "Không tìm thấy biến thể");
      if (target.status !== "ACTIVE") fail(409, "Biến thể đang ngừng bán, không thể nhập thêm");

      await variants.restore(db, variantId, quantity);
      await variants.syncProductStock(db, productId);
    } else {
      if (variantId !== null) fail(400, "Sản phẩm không có biến thể");
      if (product[0].stock_quantity > 2147483647 - quantity) fail(409, "Tồn kho vượt giới hạn");

      await db.execute("UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?",
        [quantity, productId]);
    }

    const before = target ? target.stock_quantity : product[0].stock_quantity;

    await admin.audit(db, actor, "RESTOCK_PRODUCT", "PRODUCT", productId,
      { stock: before }, { stock: before + quantity, quantity,
        variant: target ? variants.label(target) : null });

    return products.find(productId, true, db);
  });

module.exports = { listPublic, listManagement, detail, save, saveForm, changeStatus,
  addVariant, updateVariant, removeVariant, restock };
