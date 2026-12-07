const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const { loginLimiter, authLimiter } = require("../middlewares/rateLimit");
const auth = require("../controllers/authController");
const { getMe, updateMe, changePassword } = require("../controllers/userController");

router.post("/register", authLimiter, auth.register);
router.post("/login", loginLimiter, auth.login);
router.post("/refresh", authLimiter, auth.refresh);
router.post("/forgot-password", authLimiter, auth.forgotPassword);
router.post("/reset-password", authLimiter, auth.resetPassword);

// Duong dan front-end dang goi (AuthContext, Profile).
router.post("/logout", requireAuth, auth.logout);
router.get("/me", requireAuth, getMe);
router.put("/me", requireAuth, updateMe);
router.post("/change-password", requireAuth, loginLimiter, changePassword);

module.exports = router;
