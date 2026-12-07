const model = require("../models/couponModel");
const admin = require("../models/adminModel");
const withTransaction = require("../utils/withTransaction");
const { fail } = require("../utils/catalogHelpers");
const { cents, money } = require("../utils/orderMoney");

// mysql2 tra DECIMAL dang chuoi; null => khong gioi han.
const toCents = (value) => (value === null || value === undefined ? null : cents(String(value)));

// Tinh so tien giam (cents) cho tam tinh subtotalCents. Nem loi 409 neu ma khong dung duoc.
// db: connection cua transaction dat hang (dong ma da bi khoa FOR UPDATE).
const apply = async (db, rawCode, userId, subtotalCents) => {
  const coupon = await model.lockByCode(db, rawCode);

  if (!coupon || coupon.status !== "ACTIVE") fail(409, "Mã giảm giá không tồn tại hoặc đã ngừng");

  if (!Number(coupon.in_time)) fail(409, "Mã giảm giá chưa bắt đầu hoặc đã hết hạn");

  const minimum = toCents(coupon.min_order_amount) ?? 0n;

  if (subtotalCents < minimum) {
    fail(409, `Đơn tối thiểu ${Number(coupon.min_order_amount).toLocaleString("vi-VN")}đ để dùng mã này`);
  }

  const used = await model.usage(db, coupon.id, userId);

  if (coupon.usage_limit !== null && used.total >= coupon.usage_limit) {
    fail(409, "Mã giảm giá đã hết lượt sử dụng");
  }

  if (used.mine >= coupon.usage_per_user) fail(409, "Bạn đã dùng hết lượt của mã giảm giá này");

  const value = toCents(coupon.discount_value);
  let discount = coupon.discount_type === "PERCENT"
    ? (subtotalCents * value) / 10000n : value;
  const cap = toCents(coupon.max_discount);

  if (cap !== null && discount > cap) discount = cap;
  if (discount > subtotalCents) discount = subtotalCents;

  return { coupon, discount };
};

// Kiem tra truoc o trang Thanh toan (khong ghi gi); don that van tinh lai luc dat hang.
const preview = (code, userId, subtotal) => withTransaction(async (db) => {
  const { coupon, discount } = await apply(db, code, userId, cents(subtotal));

  return { code: coupon.code, description: coupon.description,
    discount_type: coupon.discount_type.toLowerCase(), discount_amount: money(discount) };
});

const list = () => withTransaction((db) => model.list(db));

const create = (data, actor) => withTransaction(async (db) => {
  const id = await model.insert(db, data);

  await admin.audit(db, actor, "CREATE_COUPON", "COUPON", id, null, { code: data.code });

  return model.find(db, id);
});

const update = (id, data, actor) => withTransaction(async (db) => {
  const current = await model.find(db, id);

  if (!current) fail(404, "Không tìm thấy mã giảm giá");

  await model.update(db, id, data);
  await admin.audit(db, actor, "UPDATE_COUPON", "COUPON", id, { code: current.code },
    { code: data.code, status: data.status });

  return model.find(db, id);
});

// Ma da co don dung thi chi ngung (INACTIVE) de giu lich su don hang.
const remove = (id, actor) => withTransaction(async (db) => {
  const current = await model.find(db, id);

  if (!current) fail(404, "Không tìm thấy mã giảm giá");

  const keep = await model.used(db, id);

  if (keep) await model.setStatus(db, id, "INACTIVE");
  else await model.remove(db, id);

  await admin.audit(db, actor, "DELETE_COUPON", "COUPON", id, { code: current.code }, null);

  return { id, deleted: !keep };
});

module.exports = { apply, preview, list, create, update, remove };
