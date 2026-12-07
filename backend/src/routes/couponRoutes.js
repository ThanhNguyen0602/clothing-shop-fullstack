const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const authorize = require("../middlewares/authorize");
const { asyncRoute } = require("../utils/catalogHelpers");
const controller = require("../controllers/couponController");

// Customer: POST /api/coupons/validate (xem truoc tien giam).
const publicRouter = express.Router();

publicRouter.post("/validate", requireAuth, authorize("CUSTOMER"), asyncRoute(controller.validate));

// Quan ly: /api/management/coupons (Manager/Admin).
const manageRouter = express.Router();

manageRouter.use(requireAuth, authorize("MANAGER", "ADMIN"));

manageRouter.get("/", asyncRoute(controller.list));
manageRouter.post("/", asyncRoute(controller.create));
manageRouter.put("/:id", asyncRoute(controller.update));
manageRouter.delete("/:id", asyncRoute(controller.remove));

module.exports = { publicRouter, manageRouter };
