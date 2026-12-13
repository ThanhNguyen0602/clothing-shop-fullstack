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

// Tải từng trang 20 đơn (mới nhất trước); backend báo còn trang sau qua pagination.has_next.
const PAGE_SIZE = 20;
const fetchOrders = page => api.get('orders/my-orders', { params: { page, limit: PAGE_SIZE } })
  .then(response => ({ rows: response.data.data || [], hasNext: Boolean(response.data.pagination?.has_next) }));

const Orders = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    fetchOrders(1)
      .then(({ rows, hasNext: more }) => { setItems(rows); setHasNext(more); })
      .catch(err => setError(apiError(err)))
      .finally(() => setLoading(false));
  }, []);

  const loadMore = () => {
    setLoadingMore(true);
    fetchOrders(page + 1)
      .then(({ rows, hasNext: more }) => {
        setItems(current => [...current, ...rows]);
        setHasNext(more);
        setPage(page + 1);
      })
      .catch(err => setError(apiError(err)))
      .finally(() => setLoadingMore(false));
  };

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

      {!loading && hasNext && (
        <div className="text-center mt-4">
          <button type="button" className="btn btn-outline-dark" disabled={loadingMore} onClick={loadMore}>
            {loadingMore ? <><Spinner animation="border" size="sm" /> Đang tải…</> : 'Xem thêm đơn cũ hơn'}
          </button>
        </div>
      )}
    </Container>
  );
};

export default Orders;
