const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const authorize = require("../middlewares/authorize");
const { asyncRoute } = require("../utils/catalogHelpers");
const controller = require("../controllers/categoryController");

const manage = [requireAuth, authorize("MANAGER", "ADMIN")];

router.get("/", asyncRoute(controller.listPublic));
// Front-end (ManageCategories, ManageProducts) lay ca danh muc dang an. Dat truoc "/:id".
router.get("/all", ...manage, asyncRoute(controller.listManagement));
router.get("/:id", asyncRoute(controller.detail));

router.post("/", ...manage, asyncRoute(controller.create));
router.put("/:id", ...manage, asyncRoute(controller.update));
router.delete("/:id", ...manage, asyncRoute(controller.remove));

module.exports = router;
