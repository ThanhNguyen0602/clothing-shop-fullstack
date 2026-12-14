// Các dòng giỏ được chọn để thanh toán, giữ qua lần tải lại trang (sessionStorage).
const KEY = "checkout_item_ids";

export const saveCheckoutSelection = (ids) => {
  sessionStorage.setItem(KEY, JSON.stringify(ids));
};

export const readCheckoutSelection = () => {
  try {
    const ids = JSON.parse(sessionStorage.getItem(KEY) || "[]");
    return Array.isArray(ids) ? ids.map(Number).filter(Number.isInteger) : [];
  } catch {
    return [];
  }
};

export const clearCheckoutSelection = () => sessionStorage.removeItem(KEY);

// Lọc giỏ theo lựa chọn; lựa chọn cũ không còn dòng nào khớp thì lấy cả giỏ.
export const pickCheckoutItems = (items, ids) => {
  const picked = items.filter((item) => ids.includes(Number(item.id)));
  return picked.length ? picked : items;
};
