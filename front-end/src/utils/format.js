// Định dạng và nhãn hiển thị dùng chung cho toàn bộ giao diện.

const vnd = new Intl.NumberFormat('vi-VN');

/** 199000 → "199.000đ" */
export const money = value => `${vnd.format(Number(value || 0))}đ`;

/** Ngày giờ theo kiểu Việt Nam. */
export const dateTime = value => (value ? new Date(value).toLocaleString('vi-VN') : '');
export const date = value => (value ? new Date(value).toLocaleDateString('vi-VN') : '');

/** Giá bán thực tế: có giá giảm hợp lệ thì dùng giá giảm. */
export const salePrice = product => {
  const price = Number(product.price);
  const sale = product.sale_price === null || product.sale_price === undefined ? null : Number(product.sale_price);
  return sale !== null && sale < price ? sale : price;
};

/** Phần trăm giảm giá, 0 nếu không giảm. */
export const discountPercent = product => {
  const price = Number(product.price);
  const sale = salePrice(product);
  return price > 0 && sale < price ? Math.round((1 - sale / price) * 100) : 0;
};

// Phí giao hàng do Admin cấu hình (shipping_fee, free_shipping_threshold trong /api/settings).
// Cùng quy tắc với back-end/utils/pricing.js; server vẫn là nơi tính tiền cuối cùng.
export const FREE_SHIP_THRESHOLD = 500000;
export const SHIPPING_FEE = 30000;
const amount = (value, fallback) => (/^\d+$/.test(String(value ?? '').trim()) ? Number(value) : fallback);
export const shippingRule = (settings = {}) => ({
  fee: amount(settings.shipping_fee, SHIPPING_FEE),
  threshold: amount(settings.free_shipping_threshold, FREE_SHIP_THRESHOLD),
});
// threshold = 0: không áp dụng miễn phí giao hàng.
export const shippingFee = (subtotal, rule = shippingRule()) =>
  (rule.threshold > 0 && subtotal >= rule.threshold ? 0 : rule.fee);
export const shippingText = rule => {
  if (!rule.fee) return 'Miễn phí giao hàng cho mọi đơn.';
  return rule.threshold > 0
    ? `Phí giao hàng ${money(rule.fee)}, miễn phí cho đơn từ ${money(rule.threshold)}.`
    : `Phí giao hàng ${money(rule.fee)} cho mỗi đơn.`;
};

export const ORDER_STATUS = {
  pending: { label: 'Chờ xác nhận' },
  confirmed: { label: 'Đã xác nhận' },
  preparing: { label: 'Đang chuẩn bị' },
  shipping: { label: 'Đang giao' },
  delivered: { label: 'Đã giao' },
  completed: { label: 'Hoàn thành' },
  cancelled: { label: 'Đã hủy' },
  delivery_failed: { label: 'Giao không thành công' },
  refund_requested: { label: 'Yêu cầu trả hàng' },
  refunded: { label: 'Đã trả hàng / hoàn tiền' },
};

/** Các bước hiển thị trên thanh tiến trình đơn hàng. */
export const ORDER_STEPS = ['pending', 'confirmed', 'preparing', 'shipping', 'delivered', 'completed'];

/** Nhãn nút chuyển trạng thái dành cho Manager/Admin. */
export const ORDER_ACTIONS = {
  confirmed: 'Xác nhận',
  preparing: 'Chuẩn bị hàng',
  shipping: 'Giao cho vận chuyển',
  delivered: 'Đã giao',
  completed: 'Hoàn thành',
  cancelled: 'Hủy đơn',
  delivery_failed: 'Giao thất bại',
};

export const PAYMENT_METHOD = {
  cod: 'Thanh toán khi nhận hàng',
  simulated: 'Thanh toán online (mô phỏng)',
};

export const PAYMENT_STATUS = {
  unpaid: { label: 'Chưa thanh toán' },
  paid: { label: 'Đã thanh toán' },
  failed: { label: 'Thanh toán lỗi' },
  refunded: { label: 'Đã hoàn tiền' },
};

export const orderStatus = status => ORDER_STATUS[status] || { label: status };
export const paymentStatus = status => PAYMENT_STATUS[status] || { label: status };
