const bcrypt = require("bcrypt");
const users = require("../models/userModel");
const v = require("../utils/authValidation");
const present = require("../utils/presenters");
const { revoke } = require("../utils/tokenDenylist");
const tokens = require("../models/authTokenModel");

const getMe = (req, res) => res.json({
  success: true, data: present.user(req.user)
});

// Nhan { name | full_name, phone } tu trang Ho so.
const updateMe = async (req, res, next) => {
  try {
    const input = v.profileInput(req.body);

    if (!input || !v.validProfile(input)) {
      return res.status(400).json({ success: false,
        message: "Họ tên không được trống, số điện thoại gồm 10–15 số" });
    }

    const user = await users.updateProfile(req.user.id, {
      full_name: input.full_name.trim(),
      phone: input.phone === null ? null : input.phone.trim()
    });

    if (!user) {
      return res.status(401).json({ success: false,
        message: "Tài khoản không còn tồn tại" });
    }

    return res.json({ success: true, data: present.user(user) });
  } catch (error) { next(error); }
};

// Doi mat khau xong thu hoi luon token hien tai; giao dien se dang nhap lai.
const changePassword = async (req, res, next) => {
  try {
    const input = v.passwordInput(req.body);

    if (!input || !v.validPasswordChange(input)) {
      return res.status(400).json({ success: false,
        message: "Mật khẩu 8–72 byte, mật khẩu mới phải khác mật khẩu hiện tại" });
    }

    const hash = await users.findHash(req.user.id);

    if (!hash || !await bcrypt.compare(input.current_password, hash)) {
      return res.status(400).json({ success: false,
        message: "Mật khẩu hiện tại không đúng" });
    }

    await users.updatePassword(req.user.id, await bcrypt.hash(input.new_password, 12));
    await revoke(req.token.value, req.token.exp);
    await tokens.revokeAllFor(req.user.id);

    return res.json({ success: true, message: "Đã đổi mật khẩu" });
  } catch (error) { next(error); }
};

module.exports = { getMe, updateMe, changePassword };
