// Cấu hình các nhóm hàng trên menu (Áo / Quần / Phụ kiện).
//
// Backend chỉ có bảng categories phẳng (Áo thun & Polo, Áo sơ mi, Quần jeans...).
// Frontend gom các danh mục đó thành nhóm dựa vào TÊN danh mục, nên khi Admin
// thêm danh mục mới như "Áo len" thì nó tự xuất hiện trong nhóm Áo mà không cần sửa code.

/** Bỏ dấu tiếng Việt và viết thường để so khớp tên danh mục. */
export const normalize = text => String(text || '')
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/đ/gi, 'd')
  .toLowerCase()
  .trim();

// photo: ảnh người thật cho thẻ danh mục ở trang chủ (đổi sang ảnh người mẫu của shop khi có);
// file lỗi hoặc chưa có thì thẻ tự dùng ảnh ở image.
// highlights: nhãn ngắn hiển thị trên thẻ danh mục ở trang chủ.
// description: ký tự xuống dòng là chỗ ngắt dòng trên thẻ (nơi khác hiển thị như khoảng trắng).
export const COLLECTIONS = [
  {
    slug: 'ao',
    label: 'Áo',
    title: 'Áo',
    description: 'Áo thun, sơ mi, hoodie\nvà áo khoác cho mọi phong cách.',
    image: '/images/home/category-ao-dark.webp',
    photo: '/images/products/shirt-006.webp',
    photoAlt: 'Một người mặc áo sơ mi linen màu be',
    highlights: ['Áo thun', 'Polo', 'Hoodie', 'Áo khoác'],
    match: name => /^ao\b/.test(name) || /hoodie|sweater|khoac/.test(name),
  },
  {
    slug: 'quan',
    label: 'Quần',
    title: 'Quần',
    description: 'Jeans, quần tây, short\nvà jogger để phối nhiều phong cách.',
    image: '/images/home/category-quan-dark.webp',
    photo: '/images/products/jean-010.webp',
    photoAlt: 'Một người mặc quần jeans ống rộng, ngồi trên ghế',
    highlights: ['Quần jeans', 'Quần tây', 'Short', 'Jogger'],
    match: name => /^quan\b/.test(name),
  },
  {
    slug: 'phu-kien',
    label: 'Phụ kiện',
    title: 'Phụ kiện',
    description: 'Nón, túi và những món nhỏ\nhoàn thiện outfit.',
    image: '/images/home/category-phu-kien-dark.webp',
    highlights: ['Nón', 'Túi xách', 'Phụ kiện khác'],
    match: name => /phu kien|^non\b|^tui\b|^mu\b|that lung|vi\b/.test(name),
  },
];

/** Gắn danh sách danh mục (từ API) vào từng nhóm. */
export const buildCollections = categories => COLLECTIONS.map(collection => ({
  ...collection,
  categories: categories.filter(category => collection.match(normalize(category.name))),
}));

/** Lối tắt mua sắm hiển thị trong mega menu của mỗi nhóm. */
export const SHOP_SHORTCUTS = [
  { label: 'Hàng mới về', params: { sort: 'newest' } },
  { label: 'Bán chạy nhất', params: { sort: 'best_selling' } },
  { label: 'Đánh giá cao', params: { sort: 'best_rated' } },
  { label: 'Đang giảm giá', params: { onSale: 'true' } },
  { label: 'Dưới 300.000đ', params: { price: 'under300' } },
];

export const PRICE_RANGES = [
  { value: 'under300', label: 'Dưới 300.000đ', params: { maxPrice: 299999 } },
  { value: '300to500', label: '300.000đ – 500.000đ', params: { minPrice: 300000, maxPrice: 500000 } },
  { value: 'over500', label: 'Trên 500.000đ', params: { minPrice: 500001 } },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'best_selling', label: 'Bán chạy' },
  { value: 'best_rated', label: 'Đánh giá cao' },
  { value: 'price_asc', label: 'Giá thấp đến cao' },
  { value: 'price_desc', label: 'Giá cao đến thấp' },
  { value: 'name_asc', label: 'Tên A–Z' },
];

/** Tạo URL tới một nhóm hàng, kèm tham số lọc tùy chọn. */
export const collectionUrl = (slug, params = {}) => {
  const query = new URLSearchParams(params).toString();
  return `/collections/${slug}${query ? `?${query}` : ''}`;
};
