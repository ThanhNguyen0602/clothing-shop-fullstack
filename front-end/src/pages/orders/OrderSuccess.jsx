import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Container, Spinner } from 'react-bootstrap';
import api from '../../utils/axiosClient';
import { money, PAYMENT_METHOD } from '../../utils/format';
import { CheckIcon } from '../../component/Icons';

// Trang cảm ơn sau khi đặt hàng thành công.
const OrderSuccess = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);

  useEffect(() => {
    const abort = new AbortController();
    api.get(`orders/${id}`, { signal: abort.signal })
      .then(response => setOrder(response.data.data))
      .catch(() => {});
    return () => abort.abort();
  }, [id]);

  return (
    <Container className="order-success py-4">
      <title>Đặt hàng thành công | TV Studio</title>
      <div className="order-success__card">
        <span className="order-success__icon"><CheckIcon size={34} /></span>
        <h1>Cảm ơn bạn đã đặt hàng!</h1>
        <p>Đơn hàng <strong>#{id}</strong> đã được ghi nhận. TV Studio sẽ xác nhận đơn trong thời gian sớm nhất.</p>

        {!order ? <Spinner animation="border" size="sm" /> : (
          <dl className="order-success__summary">
            <div><dt>Người nhận</dt><dd>{order.receiver_name} · {order.receiver_phone}</dd></div>
            <div><dt>Giao đến</dt><dd>{order.shipping_address}</dd></div>
            <div><dt>Thanh toán</dt><dd>{PAYMENT_METHOD[order.payment_method] || order.payment_method}</dd></div>
            <div><dt>Tổng tiền</dt><dd><strong>{money(order.total)}</strong></dd></div>
          </dl>
        )}

        {order?.payment_method === 'simulated' && order.payment_status !== 'paid' && (
          <p className="order-success__notice">Đơn chọn thanh toán online: vui lòng hoàn tất thanh toán trong trang chi tiết đơn hàng.</p>
        )}

        <div className="order-success__actions">
          <Link to={`/orders/${id}`} className="btn btn-dark">
            {order?.payment_method === 'simulated' && order.payment_status !== 'paid' ? 'Thanh toán ngay' : 'Xem đơn hàng'}
          </Link>
          <Link to="/products" className="btn btn-outline-dark">Tiếp tục mua sắm</Link>
        </div>
      </div>
    </Container>
  );
};

export default OrderSuccess;
