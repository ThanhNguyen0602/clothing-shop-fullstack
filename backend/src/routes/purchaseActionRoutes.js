const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const authorize = require("../middlewares/authorize");
const { asyncRoute } = require("../utils/catalogHelpers");
const orders = require("../controllers/orderWorkflowController");
const payments = require("../controllers/paymentController");
const reviews = require("../controllers/reviewController");

router.get("/products/:productId/reviews", asyncRoute(reviews.list));

// Gan guard tung route (khong dung router.use) vi router mount o "/api":
// router.use se bat ca duong dan khong ton tai va tra 401 thay vi 404.
const customer = [requireAuth, authorize("CUSTOMER")];
const staff = [requireAuth, authorize("MANAGER", "ADMIN")];

router.patch("/orders/:id/cancel", customer, asyncRoute(orders.cancel));
router.post("/orders/:id/refund-request", customer, asyncRoute(orders.requestRefund));
router.get("/orders/:id/payments", customer, asyncRoute(payments.list));
router.post("/orders/:id/payments", customer, asyncRoute(payments.create));
router.post("/orders/:id/payments/gateway", customer, asyncRoute(payments.gateway));
router.get("/payments/callback", customer, asyncRoute(payments.callback));
// Buoi 16: Customer chi tao phien; ket qua SUCCESS/FAILED do Manager/Admin gui tai
// POST /api/management/orders/:id/simulate-payment (dong vai cong thanh toan).
router.post("/products/:productId/reviews", customer, asyncRoute(reviews.create));

// Front-end: trang Kiem duyet danh gia (ManageReviews).
router.get("/reviews/management", staff, asyncRoute(reviews.management));
router.patch("/reviews/:id/status", staff, asyncRoute(reviews.moderate));

router.get("/reviews/my-reviews", customer, asyncRoute(reviews.mine));
router.put("/reviews/:id", customer, asyncRoute(reviews.edit));
router.delete("/reviews/:id", customer, asyncRoute(reviews.remove));

module.exports = router;
