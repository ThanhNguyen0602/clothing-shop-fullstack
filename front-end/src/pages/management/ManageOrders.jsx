import { useCallback, useEffect, useState } from 'react';
import { Container, Table, Form, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import api, { apiError } from '../../utils/axiosClient';
import { useToast } from '../../hooks/useToast';
import { money, dateTime, ORDER_STATUS, ORDER_ACTIONS, PAYMENT_METHOD } from '../../utils/format';
import { OrderStatusBadge, PaymentStatusBadge } from '../../component/OrderBadges';

// Phải khớp với back-end/src/services/orderWorkflowService.js (server vẫn kiểm tra lại).
const NEXT = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['shipping', 'cancelled'],
  shipping: ['delivered', 'delivery_failed'],
  delivery_failed: ['shipping', 'cancelled'],
  delivered: ['completed'],
};
const REQUESTS = 'cancel_request';

const ManageOrders = () => {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  // Ô tìm kiếm chỉ áp dụng khi bấm Tìm; các bộ lọc khác áp dụng ngay.
  const [keyword, setKeyword] = useState('');
  const [filters, setFilters] = useState({ search: '', payment_method: '', from: '', to: '' });
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const refresh = useCallback(() => api.get('management/orders', {
    params: {
      ...(status === REQUESTS ? { cancel_request: 'pending' } : { status: status || undefined }),
      search: filters.search || undefined,
      payment_method: filters.payment_method || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
    },
  })
    .then(response => { setItems(response.data.data || []); setError(''); })
    .catch(err => setError(apiError(err))), [status, filters]);

  const setFilter = (key, value) => setFilters(current => ({ ...current, [key]: value }));
  const search = event => {
    event.preventDefault();
    setFilter('search', keyword.trim());
  };
  const resetFilters = () => {
    setKeyword('');
    setStatus('');
    setFilters({ search: '', payment_method: '', from: '', to: '' });
  };
  const filtered = status || Object.values(filters).some(Boolean);

  useEffect(() => { refresh(); }, [refresh]);

  const update = async (order, to) => {
    let reason;
    if (to === 'cancelled') {
      reason = window.prompt(`Lý do hủy đơn #${order.id}?`, 'Cửa hàng hủy đơn');
      if (reason === null) return;
    }
    setBusyId(order.id);
    try {
      await api.patch(`management/orders/${order.id}/status`, { status: to, reason });
      toast.success(`Đơn #${order.id}: ${ORDER_STATUS[to].label}`);
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Container className="py-4">
      <title>Quản lý đơn hàng | TV Studio</title>
      <Link to="/management" className="back-link">← Dashboard</Link>
      <h1 className="page-title mt-2">Quản lý đơn hàng</h1>
      {error && <Alert variant="danger">{error}</Alert>}

      <Form className="order-filters my-3" onSubmit={search}>
        <Form.Control type="search" placeholder="Mã đơn (#12), tên người nhận, email" value={keyword}
          aria-label="Tìm đơn hàng" onChange={event => setKeyword(event.target.value)} />
        <Button type="submit" variant="dark">Tìm</Button>
        <Form.Select value={status} aria-label="Lọc theo trạng thái" onChange={event => setStatus(event.target.value)}>
          <option value="">Tất cả trạng thái</option>
          <option value={REQUESTS}>Có yêu cầu hủy chờ duyệt</option>
          {Object.entries(ORDER_STATUS).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
        </Form.Select>
        <Form.Select value={filters.payment_method} aria-label="Lọc theo phương thức thanh toán"
          onChange={event => setFilter('payment_method', event.target.value)}>
          <option value="">Mọi phương thức</option>
          {Object.entries(PAYMENT_METHOD).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Form.Select>
        <Form.Group className="order-filters__date">
          <Form.Label htmlFor="order-from">Từ ngày</Form.Label>
          <Form.Control id="order-from" type="date" value={filters.from} max={filters.to || undefined}
            onChange={event => setFilter('from', event.target.value)} />
        </Form.Group>
        <Form.Group className="order-filters__date">
          <Form.Label htmlFor="order-to">Đến ngày</Form.Label>
          <Form.Control id="order-to" type="date" value={filters.to} min={filters.from || undefined}
            onChange={event => setFilter('to', event.target.value)} />
        </Form.Group>
        {filtered && <Button variant="link" onClick={resetFilters}>Xóa bộ lọc</Button>}
      </Form>

      <div className="table-responsive">
        <Table hover className="align-middle">
          <thead>
            <tr><th>Đơn</th><th>Ngày đặt</th><th>Khách</th><th>Tổng</th><th>Thanh toán</th><th>Trạng thái</th><th>Thao tác</th></tr>
          </thead>
          <tbody>
            {items.map(order => (
              <tr key={order.id}>
                <td><Link to={`/orders/${order.id}`}>#{order.id}</Link></td>
                <td className="small">{dateTime(order.created_at)}</td>
                <td>{order.email}</td>
                <td>{money(order.total)}</td>
                <td>
                  <div className="small mb-1">{PAYMENT_METHOD[order.payment_method] || order.payment_method}</div>
                  <PaymentStatusBadge status={order.payment_status} />
                </td>
                <td>
                  <OrderStatusBadge status={order.status} />
                  {order.cancel_request_status === 'pending' && <div className="mt-1"><span className="status-badge status-badge--request">Yêu cầu hủy</span></div>}
                </td>
                <td>
                  {(order.cancel_request_status === 'pending' || order.status === 'refund_requested') && (
                    <Link className="btn btn-sm btn-warning me-1 mb-1" to={`/orders/${order.id}`}>Xem yêu cầu</Link>
                  )}
                  {order.cancel_request_status !== 'pending' && (NEXT[order.status] || []).map(next => (
                    <Button key={next} size="sm" className="me-1 mb-1" disabled={busyId === order.id}
                      variant={next === 'cancelled' ? 'outline-danger' : 'outline-dark'} onClick={() => update(order, next)}>
                      {ORDER_ACTIONS[next]}
                    </Button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        {!items.length && <p className="text-muted text-center py-4">{filtered ? 'Không tìm thấy đơn hàng phù hợp.' : 'Không có đơn hàng.'}</p>}
      </div>
    </Container>
  );
};

export default ManageOrders;
