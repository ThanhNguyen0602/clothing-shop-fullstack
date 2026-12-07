import { orderStatus, paymentStatus } from '../utils/format';

// Màu riêng cho từng trạng thái (định nghĩa trong styles/Shop.css), không phụ thuộc theme Bootstrap.
export const OrderStatusBadge = ({ status }) => (
  <span className={`status-badge status-badge--${status}`}>{orderStatus(status).label}</span>
);

export const PaymentStatusBadge = ({ status }) => (
  <span className={`status-badge status-badge--pay-${status}`}>{paymentStatus(status).label}</span>
);
