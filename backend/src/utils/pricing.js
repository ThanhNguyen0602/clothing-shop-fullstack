// Phi giao hang: phai khop voi front-end/src/utils/format.js (FREE_SHIP_THRESHOLD, SHIPPING_FEE).
// Server van la noi tinh tien cuoi cung; front-end chi hien thi truoc.
const FREE_SHIP_THRESHOLD_CENTS = 500000n * 100n;
const SHIPPING_FEE_CENTS = 30000n * 100n;

const shippingFeeCents = (subtotalCents) =>
  (subtotalCents >= FREE_SHIP_THRESHOLD_CENTS ? 0n : SHIPPING_FEE_CENTS);

module.exports = { shippingFeeCents, FREE_SHIP_THRESHOLD_CENTS, SHIPPING_FEE_CENTS };
