const { fail } = require("./catalogHelpers");

// Form BannerForm cua front-end (multipart, moi gia tri la chuoi).
const FIELDS = ["title", "subtitle", "badge_text", "badge_color", "link_url", "button_text",
  "text_position", "text_theme", "is_active", "starts_at", "ends_at"];

const text = (value, max, label, required = false) => {
  const result = typeof value === "string" ? value.trim() : value == null ? "" : null;

  if (result === null) fail(400, `${label} không hợp lệ`);
  if (required && !result) fail(400, `${label} không được để trống`);
  if ([...result].length > max) fail(400, `${label} tối đa ${max} ký tự`);

  return result || null;
};

const choice = (value, values, fallback, label) => {
  if (value === undefined || value === null || value === "") return fallback;
  if (!values.includes(value)) fail(400, `${label} không hợp lệ`);

  return value;
};

const time = (value, label) => {
  if (value === undefined || value === null || value === "") return null;

  const date = new Date(value);

  if (typeof value !== "string" || Number.isNaN(date.getTime())) fail(400, `${label} không hợp lệ`);

  return date;
};

const bool = (value) => {
  if (value === undefined) return true;
  if (["1", "true", true, 1].includes(value)) return true;
  if (["0", "false", false, 0].includes(value)) return false;

  return fail(400, "is_active không hợp lệ");
};

const bannerBody = (body) => {
  const b = body || {};

  if (Object.keys(b).some((key) => !FIELDS.includes(key))) {
    fail(400, "Form banner có trường không được phép");
  }

  // Chi nhan duong dan noi bo (/...) hoac http(s): chan "javascript:" va link la.
  const link = text(b.link_url, 500, "Liên kết", true);

  if (!/^\/(?!\/)/.test(link) && !/^https?:\/\//i.test(link)) {
    fail(400, "Liên kết phải bắt đầu bằng / hoặc http(s)://");
  }

  const color = text(b.badge_color, 7, "Màu nhãn");

  if (color && !/^#[0-9a-fA-F]{6}$/.test(color)) fail(400, "Màu nhãn phải có dạng #RRGGBB");

  const startsAt = time(b.starts_at, "Thời gian bắt đầu");
  const endsAt = time(b.ends_at, "Thời gian kết thúc");

  if (startsAt && endsAt && endsAt <= startsAt) {
    fail(400, "Thời gian kết thúc phải sau thời gian bắt đầu");
  }

  return {
    title: text(b.title, 120, "Tiêu đề", true),
    subtitle: text(b.subtitle, 200, "Mô tả"),
    badge_text: text(b.badge_text, 40, "Nhãn"),
    badge_color: color,
    button_text: text(b.button_text, 30, "Chữ trên nút") ?? "MUA NGAY",
    link_url: link,
    text_position: choice(b.text_position, ["left", "center", "right"], "left", "Vị trí chữ"),
    text_theme: choice(b.text_theme, ["light", "dark"], "light", "Màu chữ"),
    is_active: bool(b.is_active),
    starts_at: startsAt,
    ends_at: endsAt
  };
};

const statusBody = (body) => {
  if (!body || typeof body !== "object" || typeof body.is_active !== "boolean") {
    fail(400, "is_active phải là true hoặc false");
  }

  return body.is_active;
};

const directionBody = (body) => {
  if (!body || !["up", "down"].includes(body.direction)) fail(400, "direction phải là up hoặc down");

  return body.direction;
};

module.exports = { bannerBody, statusBody, directionBody };
