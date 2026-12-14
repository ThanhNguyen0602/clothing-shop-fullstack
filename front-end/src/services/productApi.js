import api from "../utils/axiosClient";

// Lưu ý: axios bỏ qua tham số có giá trị undefined, nên chỉ những bộ lọc đang dùng mới được gửi lên.
export const productApi = {
  /** Tìm kiếm theo từ khóa: GET /api/products/search?q=... */
  list: (params, signal) =>
    api
      .get("products/search", { params, signal })
      .then((response) => response.data),
  /** Duyệt theo danh mục / bộ lọc (không có từ khóa): GET /api/products?category=1,2,5 */
  browse: (params, signal) =>
    api.get("products", { params, signal }).then((response) => response.data),
  featured: (limit = 6, signal, params = {}) =>
    api
      .get("products", { params: { limit, ...params }, signal })
      .then((response) => response.data),
  detail: (id, signal) =>
    api.get(`products/${id}`, { signal }).then((response) => response.data),
  categories: (signal) =>
    api.get("categories", { signal }).then((response) => response.data),
};
