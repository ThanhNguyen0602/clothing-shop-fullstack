const express = require("express");
const requireAuth = require("../middlewares/requireAuth");
const authorize = require("../middlewares/authorize");
const { uploadBannerImages } = require("../middlewares/upload");
const { asyncRoute } = require("../utils/catalogHelpers");
const controller = require("../controllers/bannerController");

// Cong khai: GET /api/banners (banner dang hien o trang chu).
const publicRouter = express.Router();

publicRouter.get("/", asyncRoute(controller.listPublic));

// Quan ly: /api/management/banners (Manager/Admin). Form banner la multipart.
const manageRouter = express.Router();

manageRouter.use(requireAuth, authorize("MANAGER", "ADMIN"));

manageRouter.get("/", asyncRoute(controller.listAll));
manageRouter.post("/", uploadBannerImages, asyncRoute(controller.create));
manageRouter.put("/:id", uploadBannerImages, asyncRoute(controller.update));
manageRouter.patch("/:id/status", asyncRoute(controller.setStatus));
manageRouter.patch("/:id/order", asyncRoute(controller.move));
manageRouter.delete("/:id", asyncRoute(controller.remove));

module.exports = { publicRouter, manageRouter };
