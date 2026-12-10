// Phi giao hang: Admin cau hinh trong Cai dat (system_settings: shipping_fee,
// free_shipping_threshold). Front-end chi hien thi truoc; server tinh tien cuoi cung.
const FREE_SHIP_THRESHOLD_CENTS = 500000n * 100n;
const SHIPPING_FEE_CENTS = 30000n * 100n;
const DEFAULT_SHIPPING = { feeCents: SHIPPING_FEE_CENTS, thresholdCents: FREE_SHIP_THRESHOLD_CENTS };

// Chuoi so nguyen VND trong cai dat -> cents; sai dinh dang thi dung mac dinh.
const toCents = (value, fallback) =>
  (typeof value === "string" && /^\d{1,12}$/.test(value.trim()) ? BigInt(value.trim()) * 100n : fallback);

const shippingConfig = (settings = {}) => ({
  feeCents: toCents(settings.shipping_fee, SHIPPING_FEE_CENTS),
  thresholdCents: toCents(settings.free_shipping_threshold, FREE_SHIP_THRESHOLD_CENTS)
});

// threshold = 0: khong ap dung mien phi giao hang.
const shippingFeeCents = (subtotalCents, config = DEFAULT_SHIPPING) =>
  (config.thresholdCents > 0n && subtotalCents >= config.thresholdCents ? 0n : config.feeCents);

module.exports = { shippingFeeCents, shippingConfig, FREE_SHIP_THRESHOLD_CENTS, SHIPPING_FEE_CENTS };
