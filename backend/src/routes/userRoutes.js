const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const { loginLimiter } = require("../middlewares/rateLimit");
const { getMe, updateMe, changePassword } = require("../controllers/userController");

router.use(requireAuth);

router.get("/me", getMe);
router.put("/me", updateMe);
// Chong do mat khau hien tai bang token bi lo: chung gioi han voi /auth/login, /auth/change-password.
router.put("/me/password", loginLimiter, changePassword);

module.exports = router;
