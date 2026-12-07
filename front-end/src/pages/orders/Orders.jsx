import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Alert, Spinner, Nav } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { money, date, PAYMENT_METHOD } from '../../utils/format';
import { OrderStatusBadge, PaymentStatusBadge } from '../../component/OrderBadges';

const TABS = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ xác nhận' },
  { key: 'processing', label: 'Đang xử lý', match: ['confirmed', 'preparing'] },
  { key: 'shipping', label: 'Đang giao', match: ['shipping', 'delivered'] },
  { key: 'completed', label: 'Hoàn thành' },
  { key: 'cancelled', label: 'Đã hủy' },
];

const Orders = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');

  useEffect(() => {
    api.get('orders/my-orders')
      .then(response => setItems(response.data.data || []))
      .catch(err => setError(apiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const active = TABS.find(item => item.key === tab);
  const visible = tab === 'all' ? items : items.filter(order => (active.match || [tab]).includes(order.status));

  return (
    <Container className="orders-page py-4">
      <title>Đơn hàng của tôi | TV Studio</title>
      <h1 className="page-title">Đơn hàng của tôi</h1>
      {error && <Alert variant="danger">{error}</Alert>}

      <Nav variant="underline" activeKey={tab} onSelect={key => setTab(key)} className="orders-tabs mb-4">
        {TABS.map(item => <Nav.Item key={item.key}><Nav.Link eventKey={item.key}>{item.label}</Nav.Link></Nav.Item>)}
      </Nav>

      {loading ? (
        <div className="text-center py-5"><Spinner animation="border" size="sm" /> Đang tải đơn hàng…</div>
      ) : !visible.length ? (
        <div className="empty-state">
          <p>{items.length ? `Không có đơn ở trạng thái "${active.label}".` : 'Bạn chưa có đơn hàng nào.'}</p>
          {!items.length && <Link to="/products" className="btn btn-dark">Mua sắm ngay</Link>}
        </div>
      ) : (
        <div className="order-list">
          {visible.map(order => (
            <Link key={order.id} to={`/orders/${order.id}`} className="order-row">
              <div>
                <strong>Đơn #{order.id}</strong>
                <small>Đặt ngày {date(order.created_at)}</small>
              </div>
              <div className="order-row__badges">
                <OrderStatusBadge status={order.status} />
                {order.payment_method === 'simulated' && <PaymentStatusBadge status={order.payment_status} />}
              </div>
              <div className="order-row__payment">{PAYMENT_METHOD[order.payment_method] || order.payment_method}</div>
              <div className="order-row__total">{money(order.total)}</div>
              <span className="order-row__more" aria-hidden="true">›</span>
            </Link>
          ))}
        </div>
      )}
    </Container>
  );
};

export default Orders;
