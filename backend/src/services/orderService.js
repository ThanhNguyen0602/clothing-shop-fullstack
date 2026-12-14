const { randomUUID } = require("crypto");
const withTransaction = require("../utils/withTransaction");
const cart = require("../models/commerceModel");
const orders = require("../models/orderModel");
const checkout = require("../models/checkoutModel");
const { unavailable, unitCents, lockLine } = require("./cartService");
const { fail } = require("../utils/catalogHelpers");
const { cents, money } = require("../utils/orderMoney");
const { shippingFeeCents, shippingConfig } = require("../utils/pricing");
const present = require("../utils/presenters");
const coupons = require("./couponService");
const couponModel = require("../models/couponModel");
const { mockPaymentEnabled } = require("../utils/mockPayment");

const create = (userId, body) =>
  withTransaction(async (db) => {
    // Chan truoc khi khoa gio va tru kho: thanh toan mo phong tat thi don online se ket mai.
    if (body.payment_method === "SIMULATED" && !mockPaymentEnabled()) {
      fail(409, "Thanh toán online đang tạm tắt, vui lòng chọn COD");
    }

    const cartId = await cart.lockCart(db, userId);
    const rows = await cart.items(db, cartId);
    // Khong chon dong cu the (front-end) => dat toan bo gio.
    const itemIds = body.cart_item_ids ?? rows.map((row) => row.id);
    const selected = rows.filter((row) => itemIds.includes(row.id));

    if (!itemIds.length) fail(409, "Giỏ hàng đang trống");

    if (selected.length !== itemIds.length) {
      fail(409, "Giỏ đã thay đổi hoặc có dòng không thuộc giỏ của bạn");
    }

    const lines = [];
    let subtotal = 0n;

    for (const row of selected) {
      const { product, variant, needsVariant } = await lockLine(
        db,
        row.product_id,
        row.variant_id,
      );

      if (row.variant_id && !variant) fail(409, "Phân loại này không còn bán");

      const reason = unavailable(product, row.quantity, variant, needsVariant);

      if (reason) fail(409, reason);

      const unit = unitCents(product, variant);
      const lineTotal = money(unit * BigInt(row.quantity));
      subtotal += cents(lineTotal);
      lines.push({
        product,
        variant,
        quantity: row.quantity,
        unitPrice: money(unit),
        lineTotal,
      });
    }

    let shippingMethodId = null;

    if (body.shipping_method_id !== null) {
      if (!(await checkout.lockShipping(db, body.shipping_method_id))) {
        fail(409, "Phương thức vận chuyển không khả dụng");
      }
      shippingMethodId = body.shipping_method_id;
    } else {
      shippingMethodId = (await checkout.defaultShipping(db))?.id ?? null;
    }

    const payment = await checkout.lockPayment(db, body.payment_method);

    if (!payment) fail(409, "Phương thức thanh toán không khả dụng");

    // Phi ship theo cau hinh cua Admin (utils/pricing.js), tinh tren tam tinh truoc giam.
    const fee = shippingFeeCents(
      subtotal,
      shippingConfig(await checkout.shippingSettings(db)),
    );
    // Ma giam gia: kiem tra va tinh lai o server (khoa dong coupon trong transaction).
    const applied = body.coupon_code
      ? await coupons.apply(db, body.coupon_code, userId, subtotal)
      : null;
    const discount = applied ? applied.discount : 0n;
    const totals = {
      subtotal: money(subtotal),
      shipping_fee: money(fee),
      discount_amount: money(discount),
      total_amount: money(subtotal + fee - discount),
    };
    const code = `ORD-${randomUUID()}`;
    const status =
      body.payment_method === "COD"
        ? "PENDING_CONFIRMATION"
        : "PENDING_PAYMENT";
    const id = await orders.insert(
      db,
      userId,
      {
        ...body,
        shipping_method_id: shippingMethodId,
        coupon_id: applied?.coupon.id ?? null,
      },
      totals,
      payment.id,
      code,
      status,
    );

    for (const line of lines) {
      await orders.addItem(db, id, line);
    }

    if (applied) {
      await couponModel.recordUsage(
        db,
        applied.coupon.id,
        userId,
        id,
        totals.discount_amount,
      );
    }

    await orders.beginHistory(db, id, userId, status);
    await cart.removeItems(db, cartId, itemIds);
    await cart.touch(db, cartId);

    return {
      id,
      order_code: code,
      ...totals,
      coupon_code: applied?.coupon.code ?? null,
      total: totals.total_amount,
      order_status: status,
      status: present.orderStatus(status),
      payment_method: body.payment_method.toLowerCase(),
      payment_status: "unpaid",
    };
  });

const list = (userId, page, limit) => orders.list(userId, page, limit);

// Customer chi xem don cua minh; Manager/Admin xem duoc moi don.
const detail = (actor, id) =>
  withTransaction(async (db) => {
    const order =
      actor.role === "CUSTOMER"
        ? await orders.detail(db, actor.id, id)
        : await orders.detail(db, null, id);

    if (!order) fail(404, "Không tìm thấy đơn hàng");

    return order;
  });

module.exports = { create, list, detail };
