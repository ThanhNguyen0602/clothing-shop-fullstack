const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const authorize = require("../middlewares/authorize");
const { asyncRoute } = require("../utils/catalogHelpers");
const controller = require("../controllers/orderController");

// Guard tung route (khong dung router.use): PATCH /orders/:id/cancel nam o purchaseActionRoutes,
// va trang chi tiet don (front-end /orders/:id) mo cho ca Manager/Admin.
const customer = [requireAuth, authorize("CUSTOMER")];
const anyRole = [requireAuth, authorize("CUSTOMER", "MANAGER", "ADMIN")];

router.post("/", customer, asyncRoute(controller.create));
router.get("/my-orders", customer, asyncRoute(controller.mine));
router.get("/:id", anyRole, asyncRoute(controller.detail));

module.exports = router;
