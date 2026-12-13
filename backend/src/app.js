const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const productRoutes = require("./routes/productRoutes");
const managementRoutes = require("./routes/managementRoutes");
const brandRoutes = require("./routes/brandRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const checkoutRoutes = require("./routes/checkoutRoutes");
const orderWorkflowRoutes = require("./routes/orderWorkflowRoutes");
const purchaseActionRoutes = require("./routes/purchaseActionRoutes");
const addressRoutes = require("./routes/addressRoutes");
const adminRoutes = require("./routes/adminRoutes");
const settingRoutes = require("./routes/settingRoutes");
const bannerRoutes = require("./routes/bannerRoutes");
const couponRoutes = require("./routes/couponRoutes");
const { apiLimiter } = require("./middlewares/rateLimit");
const { maintenance } = require("./middlewares/maintenance");

const app = express();

// Chay sau proxy (vd Nginx) thi dat TRUST_PROXY=1 de rate limit doc dung IP khach.
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
app.disable("x-powered-by");
// Header bao mat (X-Frame-Options, X-Content-Type-Options, HSTS...). Anh /uploads duoc
// front-end (cong khac) hien thi nen cho phep cross-origin cho tai nguyen tinh.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
// FRONTEND_URL co the gom nhieu dia chi, cach nhau dau phay (vd localhost va ban deploy Vercel).
const allowedOrigins = (process.env.FRONTEND_URL || "").split(",").map((url) => url.trim())
  .filter(Boolean);

// Thieu FRONTEND_URL thi cors() se cho MOI domain goi API: dung server ngay de sua .env.
if (!allowedOrigins.length) {
  throw new Error("Thiếu FRONTEND_URL trong .env (domain front-end được phép gọi API)");
}

app.use(cors({ origin: allowedOrigins.length > 1 ? allowedOrigins : allowedOrigins[0] }));
app.use(express.json({ limit: "100kb" }));

// Anh san pham da upload (buoi 13–14); ten file do server sinh.
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.get("/", (req, res) => {
  res.json({ message: "E-commerce API is running" });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, data: { status: "ok", time: new Date().toISOString() } });
});

app.use("/api", apiLimiter);
// Bao tri: chan dang ky, gio hang, dat hang, thanh toan (Manager/Admin van quan ly binh thuong).
app.use(["/api/auth/register", "/api/cart", "/api/orders", "/api/checkout", "/api/payments"],
  maintenance);

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/banners", bannerRoutes.publicRouter);
app.use("/api/management/banners", bannerRoutes.manageRouter);
app.use("/api/management/coupons", couponRoutes.manageRouter);
app.use("/api/management", managementRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/addresses", addressRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/coupons", couponRoutes.publicRouter);
app.use("/api/management", orderWorkflowRoutes);
app.use("/api", purchaseActionRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Không tìm thấy API" });
});

app.use(require("./middlewares/errorHandler"));

module.exports = app;
