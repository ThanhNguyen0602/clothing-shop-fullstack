const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const users = require("../models/userModel");
const v = require("../utils/authValidation");
const present = require("../utils/presenters");
const { randomBytes, randomUUID } = require("crypto");
const { revoke, hash } = require("../utils/tokenDenylist");
const tokens = require("../models/authTokenModel");

const ACCESS_SECONDS = 3600;
const REFRESH_SECONDS = 7 * 24 * 3600;
const RESET_SECONDS = 30 * 60;
// Hash gia (cung cost 12 voi hash that): email khong ton tai van ton thoi gian bcrypt nhu
// email co that, nen khong do duoc email da dang ky qua thoi gian phan hoi cua /auth/login.
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString("hex"), 12);

const secret = () => {
  const value = process.env.JWT_SECRET;

  if (!value || Buffer.byteLength(value) < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes");
  }

  return value;
};

// Access token (JWT 1 gio) + refresh token ngau nhien (7 ngay, luu SHA-256 trong CSDL).
const issue = async (userId) => {
  const token = jwt.sign({}, secret(), {
    // jwtid ngau nhien: hai lan dang nhap trong cung mot giay van ra hai token khac nhau.
    algorithm: "HS256", subject: String(userId), expiresIn: "1h", jwtid: randomUUID()
  });
  const refreshToken = randomBytes(32).toString("hex");

  await tokens.insert(userId, "REFRESH", hash(refreshToken), REFRESH_SECONDS);

  return { token, refreshToken, tokenType: "Bearer", expiresIn: ACCESS_SECONDS };
};

const isToken = (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);

// Nhan { name | full_name, email, phone, password, confirm? } tu trang Dang ky.
const register = async (req, res, next) => {
  try {
    const input = v.registerInput(req.body);

    if (input?.mismatch) {
      return res.status(400).json({ success: false, message: "Mật khẩu xác nhận không khớp" });
    }

    if (!input || !v.validRegister(input)) {
      return res.status(400).json({ success: false,
        message: "Kiểm tra họ tên, email, điện thoại (10–15 số) và mật khẩu (tối thiểu 8 ký tự)" });
    }

    const data = {
      full_name: input.full_name.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim()
    };

    const hash = await bcrypt.hash(input.password, 12);
    const user = await users.createCustomer(data, hash);

    return res.status(201).json({ success: true, message: "Đăng ký thành công",
      data: present.user(user) });
  } catch (error) { next(error); }
};

// Tra { success, token, data: user } dung nhu AuthContext.login cua front-end doc.
const login = async (req, res, next) => {
  try {
    if (!v.validLogin(req.body)) {
      return res.status(400).json({ success: false,
        message: "Email hoặc mật khẩu không đúng định dạng" });
    }

    const user = await users.findForLogin(
      req.body.email.trim().toLowerCase());
    const matches = await bcrypt.compare(req.body.password,
      user?.password_hash ?? DUMMY_HASH) && Boolean(user);

    if (!matches) {
      return res.status(401).json({ success: false,
        message: "Email hoặc mật khẩu không đúng" });
    }

    if (user.status !== "ACTIVE") {
      return res.status(403).json({ success: false,
        message: "Tài khoản không được phép truy cập" });
    }

    const { password_hash, ...profile } = user;

    return res.json({ success: true, ...await issue(user.id), data: present.user(profile) });
  } catch (error) { next(error); }
};

// Thu hoi access token dang dung (requireAuth da gan req.token) va refresh token neu gui kem.
const logout = async (req, res, next) => {
  try {
    await revoke(req.token.value, req.token.exp);

    if (isToken(req.body?.refreshToken)) {
      await tokens.consume(hash(req.body.refreshToken), "REFRESH");
    }

    res.json({ success: true, message: "Đã đăng xuất" });
  } catch (error) { next(error); }
};

// POST /auth/refresh { refreshToken }: doi refresh token cu (dung mot lan) lay cap token moi.
const refresh = async (req, res, next) => {
  try {
    const value = req.body?.refreshToken;
    const userId = isToken(value) ? await tokens.consume(hash(value), "REFRESH") : null;
    const user = userId && await users.findById(userId);

    if (!user || user.status !== "ACTIVE") {
      return res.status(401).json({ success: false,
        message: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại" });
    }

    return res.json({ success: true, ...await issue(user.id), data: present.user(user) });
  } catch (error) { next(error); }
};

// POST /auth/forgot-password { email }: luon tra cung mot thong bao de khong lo email nao ton tai.
// Do an chua co may chu email: ngoai moi truong production, API tra kem resetToken de demo.
const forgotPassword = async (req, res, next) => {
  try {
    const email = req.body?.email;

    if (!v.validEmail(email)) {
      return res.status(400).json({ success: false, message: "Email không đúng định dạng" });
    }

    const user = await users.findForLogin(email.trim().toLowerCase());
    const body = { success: true,
      message: "Nếu email đã đăng ký, hướng dẫn đặt lại mật khẩu sẽ được gửi tới email đó" };

    if (user && user.status === "ACTIVE") {
      const resetToken = randomBytes(32).toString("hex");

      await tokens.insert(user.id, "RESET", hash(resetToken), RESET_SECONDS);

      if (process.env.NODE_ENV !== "production") {
        body.data = { resetToken, expiresIn: RESET_SECONDS };
      }
    }

    return res.json(body);
  } catch (error) { next(error); }
};

// POST /auth/reset-password { token, password, confirm }.
const resetPassword = async (req, res, next) => {
  try {
    const input = v.resetInput(req.body);

    if (!input) {
      return res.status(400).json({ success: false,
        message: "Token không hợp lệ, mật khẩu tối thiểu 8 ký tự và phải khớp xác nhận" });
    }

    const userId = await tokens.consume(hash(input.token), "RESET");

    if (!userId) {
      return res.status(400).json({ success: false,
        message: "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn" });
    }

    await users.updatePassword(userId, await bcrypt.hash(input.password, 12));
    await tokens.revokeAllFor(userId);

    return res.json({ success: true, message: "Đã đặt lại mật khẩu, vui lòng đăng nhập" });
  } catch (error) { next(error); }
};

module.exports = { register, login, logout, refresh, forgotPassword, resetPassword,
  isToken };
