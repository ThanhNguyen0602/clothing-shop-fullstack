// "Áo Thun Đen Basic" -> "ao-thun-den-basic" (bo dau tieng Viet, chi giu a-z, 0-9, "-").
const slugify = (text, max = 200) => String(text || "")
  .normalize("NFD")
  .replace(/[̀-ͯ]/g, "")
  .replace(/đ/g, "d").replace(/Đ/g, "D")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "")
  .slice(0, max)
  .replace(/-+$/g, "") || "item";

// Them hau to -2, -3... cho toi khi isTaken(gia tri) tra false.
const uniqueValue = async (base, isTaken, max = 200) => {
  for (let index = 1; index < 1000; index += 1) {
    const suffix = index === 1 ? "" : `-${index}`;
    const value = `${base.slice(0, max - suffix.length)}${suffix}`;

    if (!await isTaken(value)) return value;
  }

  return `${base.slice(0, max - 9)}-${Date.now().toString(36)}`;
};

module.exports = { slugify, uniqueValue };
