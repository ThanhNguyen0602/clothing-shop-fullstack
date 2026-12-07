import { useCallback, useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Button, Alert, Form, Spinner } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useCart } from '../../context/CartContext';
import { money, dateTime, ORDER_STEPS, orderStatus, PAYMENT_METHOD } from '../../utils/format';
import { OrderStatusBadge, PaymentStatusBadge } from '../../component/OrderBadges';

// Thanh tiến trình đơn hàng: mỗi bước lấy thời điểm từ lịch sử trạng thái.
const OrderProgress = ({ order }) => {
  if (order.status === 'cancelled') {
    const cancelled = order.history.find(item => item.new_status === 'cancelled');
    return (
      <div className="order-cancelled">
        <strong>Đơn hàng đã bị hủy</strong>
        {cancelled && <span>{dateTime(cancelled.created_at)}</span>}
        {order.cancel_reason && <p>Lý do: {order.cancel_reason}</p>}
      </div>
    );
  }
  // Giao thất bại dừng ở bước "Đang giao"; trả hàng dừng ở bước "Đã giao".
  const step = { delivery_failed: 'shipping', refund_requested: 'delivered', refunded: 'delivered' }[order.status] || order.status;
  const currentIndex = ORDER_STEPS.indexOf(step);
  return (
    <>
      {step !== order.status && (
        <div className="order-cancelled mb-3">
          <strong>{orderStatus(order.status).label}</strong>
          {order.cancel_reason && order.status !== 'delivery_failed' && <p>Lý do: {order.cancel_reason}</p>}
        </div>
      )}
    <ol className="order-progress">
      {ORDER_STEPS.map((step, index) => {
        const record = order.history.find(item => item.new_status === step);
        const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo';
        return (
          <li key={step} className={`order-progress__step is-${state}`}>
            <span className="order-progress__dot">{index < currentIndex ? '✓' : index + 1}</span>
            <strong>{orderStatus(step).label}</strong>
            {record && <small>{dateTime(record.created_at)}</small>}
          </li>
        );
      })}
    </ol>
    </>
  );
};

const ReviewForm = ({ item, orderId }) => {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.post(`products/${item.product_id}/reviews`, { order_id: orderId, rating, content });
      setSent(true);
      toast.success('Cảm ơn bạn đã đánh giá!');
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent) return <div className="review-form is-sent"><b>{item.product_name}</b><span>✓ Đã gửi đánh giá</span></div>;
  return (
    <form className="review-form" onSubmit={submit}>
      <b>{item.product_name}</b>
      <div className="review-form__stars" role="radiogroup" aria-label="Số sao">
        {[1, 2, 3, 4, 5].map(value => (
          <button type="button" key={value} className={value <= rating ? 'is-on' : ''} aria-label={`${value} sao`}
            onClick={() => setRating(value)}>★</button>
        ))}
      </div>
      <div className="review-form__row">
        <Form.Control value={content} onChange={event => setContent(event.target.value)} required
          placeholder="Chia sẻ cảm nhận về chất liệu, form dáng..." />
        <Button type="submit" variant="dark" disabled={busy || !content.trim()}>Gửi</Button>
      </div>
    </form>
  );
};

const OrderDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [order, setOrder] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isCustomer = user?.role === 'customer';
  const { refreshCart } = useCart();
  const navigate = useNavigate();
  const [refundReason, setRefundReason] = useState('');
  const [note, setNote] = useState(null);

  const refresh = useCallback(() => api.get(`orders/${id}`)
    .then(response => {
      setOrder(response.data.data);
      setNote(response.data.data.internal_note ?? '');
      setError('');
    })
    .catch(err => setError(apiError(err))), [id]);

  useEffect(() => { refresh(); }, [refresh]);

  // Chạy một thao tác, báo kết quả bằng thông báo của server rồi tải lại đơn.
  const run = async (action, fallback) => {
    setBusy(true);
    try {
      const response = await action();
      toast.success(response.data.message || fallback);
      await refresh();
      return true;
    } catch (err) {
      toast.error(apiError(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    const question = directCancel ? 'Bạn chắc chắn muốn hủy đơn hàng này?' : 'Gửi yêu cầu hủy cho cửa hàng duyệt?';
    if (!window.confirm(question)) return;
    if (await run(() => api.patch(`orders/${id}/cancel`, { reason }), 'Đã hủy đơn hàng')) setReason('');
  };

  const requestRefund = async () => {
    if (!window.confirm('Gửi yêu cầu trả hàng / hoàn tiền cho đơn này?')) return;
    if (await run(() => api.post(`orders/${id}/refund-request`, { reason: refundReason.trim() }), 'Đã gửi yêu cầu')) setRefundReason('');
  };

  const decide = (kind, action) => {
    const label = action === 'approve' ? 'đồng ý' : 'từ chối';
    const answer = window.prompt(`Ghi chú khi ${label} (có thể bỏ trống):`, '');
    if (answer === null) return;
    run(() => api.patch(`management/orders/${id}/${kind}`, { action, note: answer.trim() || undefined }), 'Đã cập nhật');
  };

  const saveNote = () => run(() => api.patch(`management/orders/${id}/note`, { internal_note: note.trim() || null }), 'Đã lưu ghi chú');

  // Mua lại: thêm các sản phẩm của đơn vào giỏ (server kiểm tra tồn kho từng dòng).
  const reorder = async () => {
    setBusy(true);
    const failed = [];
    for (const item of order.items) {
      try {
        await api.post('cart', { product_id: item.product_id, variant_id: item.variant_id || 0, quantity: item.quantity });
      } catch (err) {
        failed.push(`${item.product_name}: ${apiError(err)}`);
      }
    }
    await refreshCart();
    setBusy(false);
    if (failed.length) toast.error(`Không thêm được: ${failed.join('; ')}`);
    if (failed.length < order.items.length) navigate('/cart');
  };

  const pay = async result => {
    setBusy(true);
    try {
      await api.post(`payments/${id}/simulate`, { result });
      if (result === 'success') toast.success('Thanh toán thành công');
      else toast.error('Thanh toán thất bại, bạn có thể thử lại');
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <Container className="py-4">
        <Alert variant="light">{error}</Alert>
        <Link to={isCustomer ? '/orders' : '/management/orders'}>← Quay lại</Link>
      </Container>
    );
  }
  if (!order) return <div className="text-center py-5"><Spinner animation="border" size="sm" /> Đang tải đơn hàng…</div>;

  const request = order.cancel_request_status;
  const directCancel = order.status === 'pending' && order.payment_status !== 'paid';
  const canCancel = isCustomer && !request && ['pending', 'confirmed', 'preparing'].includes(order.status);
  const canReorder = isCustomer && ['completed', 'cancelled', 'refunded', 'delivered'].includes(order.status);
  const canPay = isCustomer && order.payment_method === 'simulated' && order.status !== 'cancelled' && order.payment_status !== 'paid';

  return (
    <Container className="order-detail-page py-4">
      <title>{`Đơn hàng #${id} | TV Studio`}</title>
      <Link to={isCustomer ? '/orders' : '/management/orders'} className="back-link">
        ← {isCustomer ? 'Đơn hàng của tôi' : 'Quản lý đơn hàng'}
      </Link>
      <div className="order-detail-head">
        <h1 className="page-title mb-0">Đơn hàng #{id}</h1>
        <OrderStatusBadge status={order.status} />
      </div>
      <p className="text-muted">Đặt lúc {dateTime(order.created_at)}{order.order_code && ` · Mã ${order.order_code}`}</p>
      <div className="d-flex gap-2 flex-wrap mb-3 no-print">
        <Button variant="outline-dark" size="sm" onClick={() => window.print()}>In hóa đơn</Button>
        {canReorder && <Button variant="dark" size="sm" disabled={busy} onClick={reorder}>Mua lại</Button>}
      </div>

      {request === 'pending' && (
        <Alert variant="warning" className="no-print">
          <strong>{isCustomer ? 'Bạn đã gửi yêu cầu hủy đơn.' : 'Khách yêu cầu hủy đơn.'}</strong>
          {order.cancel_request_reason && <span> Lý do: {order.cancel_request_reason}</span>}
          {!isCustomer && (
            <div className="d-flex gap-2 mt-2">
              <Button size="sm" variant="danger" disabled={busy} onClick={() => decide('cancel-request', 'approve')}>Đồng ý hủy</Button>
              <Button size="sm" variant="outline-dark" disabled={busy} onClick={() => decide('cancel-request', 'reject')}>Từ chối</Button>
            </div>
          )}
        </Alert>
      )}
      {request === 'rejected' && order.status !== 'cancelled' && (
        <Alert variant="light" className="no-print">Cửa hàng đã từ chối yêu cầu hủy đơn.</Alert>
      )}
      {!isCustomer && order.status === 'refund_requested' && (
        <Alert variant="warning" className="no-print">
          <strong>Khách yêu cầu trả hàng / hoàn tiền.</strong>
          {order.cancel_reason && <span> Lý do: {order.cancel_reason}</span>}
          <div className="d-flex gap-2 mt-2">
            <Button size="sm" variant="danger" disabled={busy} onClick={() => decide('refund', 'approve')}>Đồng ý trả hàng</Button>
            <Button size="sm" variant="outline-dark" disabled={busy} onClick={() => decide('refund', 'reject')}>Từ chối</Button>
          </div>
        </Alert>
      )}

      <section className="checkout-card mb-4"><OrderProgress order={order} /></section>

      {canPay && (
        <Alert variant="warning" className="order-pay no-print">
          <div>
            <strong>Đơn hàng chưa được thanh toán</strong>
            <p className="mb-0">Cổng thanh toán mô phỏng dùng cho đồ án, không chuyển tiền thật.</p>
          </div>
          <div className="d-flex gap-2">
            <Button variant="dark" disabled={busy} onClick={() => pay('success')}>Thanh toán thành công</Button>
            <Button variant="outline-danger" disabled={busy} onClick={() => pay('failed')}>Mô phỏng thất bại</Button>
          </div>
        </Alert>
      )}

      <Row className="g-4">
        <Col lg={8}>
          <section className="checkout-card">
            <h4>Sản phẩm</h4>
            {order.items.map(item => (
              <div key={item.id} className="order-item">
                <Link to={`/products/${item.product_id}`}>{item.product_name}</Link>
                <span>× {item.quantity}</span>
                <span>{money(item.unit_price)}</span>
                <strong>{money(item.subtotal ?? item.unit_price * item.quantity)}</strong>
              </div>
            ))}
            <div className="order-totals">
              <p><span>Tạm tính</span><span>{money(order.subtotal)}</span></p>
              <p><span>Phí giao hàng</span><span>{Number(order.shipping_fee) ? money(order.shipping_fee) : 'Miễn phí'}</span></p>
              {Number(order.discount_amount) > 0 && <p><span>Giảm giá</span><span>−{money(order.discount_amount)}</span></p>}
              <p className="order-summary__total"><span>Tổng cộng</span><span>{money(order.total)}</span></p>
            </div>
          </section>

          {isCustomer && order.status === 'completed' && (
            <section className="checkout-card mt-4">
              <h4>Đánh giá sản phẩm đã mua</h4>
              {order.items.map(item => <ReviewForm key={item.id} item={item} orderId={order.id} />)}
            </section>
          )}
        </Col>

        <Col lg={4}>
          <section className="checkout-card">
            <h4>Giao hàng</h4>
            <p className="mb-1"><strong>{order.receiver_name}</strong> · {order.receiver_phone}</p>
            <p className="text-muted">{order.shipping_address}</p>
            {order.note && <p className="small">Ghi chú: {order.note}</p>}
            <h4 className="mt-4">Thanh toán</h4>
            <p className="mb-2">{PAYMENT_METHOD[order.payment_method] || order.payment_method}</p>
            <PaymentStatusBadge status={order.payment_status} />
          </section>

          {!isCustomer && note !== null && (
            <section className="checkout-card mt-4 no-print">
              <h4>Ghi chú nội bộ</h4>
              <p className="small text-muted">Chỉ nhân viên cửa hàng thấy ghi chú này.</p>
              <Form.Control as="textarea" rows={3} maxLength={3000} value={note} onChange={event => setNote(event.target.value)} />
              <Button className="mt-2" size="sm" variant="dark" disabled={busy} onClick={saveNote}>Lưu ghi chú</Button>
            </section>
          )}

          {isCustomer && order.status === 'delivered' && (
            <section className="checkout-card mt-4 no-print">
              <h4>Trả hàng / hoàn tiền</h4>
              <Form.Control as="textarea" rows={2} maxLength={1000} className="mb-2" value={refundReason}
                placeholder="Lý do (ví dụ: không vừa size, lỗi sản phẩm)" onChange={event => setRefundReason(event.target.value)} />
              <Button variant="outline-danger" className="w-100" disabled={busy || !refundReason.trim()} onClick={requestRefund}>Gửi yêu cầu trả hàng</Button>
            </section>
          )}

          {canCancel && (
            <section className="checkout-card mt-4 no-print">
              <h4>Hủy đơn hàng</h4>
              {!directCancel && <p className="small text-muted">Đơn đã được cửa hàng xác nhận hoặc đã thanh toán: yêu cầu hủy sẽ chờ cửa hàng duyệt.</p>}
              <Form.Select className="mb-2" value={reason} onChange={event => setReason(event.target.value)}>
                <option value="">Chọn lý do hủy</option>
                <option>Muốn thay đổi địa chỉ giao hàng</option>
                <option>Muốn thay đổi sản phẩm / size</option>
                <option>Tìm thấy giá tốt hơn</option>
                <option>Không còn nhu cầu</option>
                <option>Lý do khác</option>
              </Form.Select>
              <Button variant="outline-danger" className="w-100" disabled={busy || !reason} onClick={cancel}>{directCancel ? 'Hủy đơn hàng' : 'Gửi yêu cầu hủy'}</Button>
            </section>
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default OrderDetails;
