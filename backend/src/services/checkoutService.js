const checkout = require("../models/checkoutModel");
const { mockPaymentEnabled } = require("../utils/mockPayment");

// An "Thanh toan online" khi .env tat thanh toan mo phong, du Admin dang bat trong Cai dat.
const options = async () => {
  const shipping_methods = await checkout.listShipping();
  const payment_methods = (await checkout.listPayments())
    .filter((item) => item.code !== "SIMULATED" || mockPaymentEnabled());

  return { shipping_methods, payment_methods };
};

module.exports = { options };
