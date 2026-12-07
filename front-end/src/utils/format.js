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

// Phải khớp với back-end/utils/pricing.js. Server vẫn là nơi tính tiền cuối cùng.
export const FREE_SHIP_THRESHOLD = 500000;
export const SHIPPING_FEE = 30000;
export const shippingFee = subtotal => (subtotal >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_FEE);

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
