import { useCallback, useEffect, useState } from 'react';
import { Container, Table, Form, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import api, { apiError } from '../../utils/axiosClient';
import { useToast } from '../../context/ToastContext';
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
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const refresh = useCallback(() => api.get('management/orders', {
    params: status === REQUESTS ? { cancel_request: 'pending' } : { status: status || undefined },
  })
    .then(response => { setItems(response.data.data || []); setError(''); })
    .catch(err => setError(apiError(err))), [status]);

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

      <Form.Select className="my-3" style={{ maxWidth: 260 }} value={status} onChange={event => setStatus(event.target.value)}>
        <option value="">Tất cả trạng thái</option>
        <option value={REQUESTS}>Có yêu cầu hủy chờ duyệt</option>
        {Object.entries(ORDER_STATUS).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
      </Form.Select>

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
        {!items.length && <p className="text-muted text-center py-4">Không có đơn hàng.</p>}
      </div>
    </Container>
  );
};

export default ManageOrders;
