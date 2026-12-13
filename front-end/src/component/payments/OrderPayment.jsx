import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Spinner, Table } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useToast } from '../../hooks/useToast';
import { money, dateTime } from '../../utils/format';

const ATTEMPT_LABEL = {
  PENDING: 'Đang chờ cổng xử lý',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
  CANCELLED: 'Đã hủy'
};

// Lịch sử giao dịch: dùng chung cho Customer và Manager/Admin.
const PaymentHistory = ({ attempts }) => {
  if (!attempts.length) return <p className="small text-muted mb-0">Chưa có giao dịch nào.</p>;

  return (
    <Table size="sm" responsive className="small mb-0">
      <thead><tr><th>Mã giao dịch</th><th>Số tiền</th><th>Kết quả</th><th>Thời gian</th></tr></thead>
      <tbody>
        {attempts.map(item => (
          <tr key={item.id}>
            <td className="text-break">{item.transaction_code}</td>
            <td>{money(item.amount)}</td>
            <td>{ATTEMPT_LABEL[item.status] || item.status}</td>
            <td>{dateTime(item.paid_at || item.created_at)}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

// Customer tạo phiên rồi được chuyển sang cổng TV Pay mô phỏng để tự thanh toán.
// Manager/Admin vẫn có thể đóng vai cổng (Buổi 16) để xử lý phiên khách bỏ dở.
// Trạng thái chính thức luôn đọc lại từ server.
const OrderPayment = ({ orderId, isCustomer, onChanged }) => {
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const path = isCustomer ? `orders/${orderId}/payments` : `management/orders/${orderId}/payments`;

  const load = useCallback(() => api.get(path)
    .then(response => { setData(response.data.data); setError(''); })
    .catch(err => setError(apiError(err))), [path]);

  useEffect(() => { load(); }, [load]);

  const run = async (action, message) => {
    setBusy(true);
    try {
      await action();
      if (message) toast.success(message);
      await load();
      await onChanged?.();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const openGateway = code => navigate(`/payment-gateway/${orderId}?code=${encodeURIComponent(code)}`);
  const startPayment = async () => {
    setBusy(true);
    try {
      const response = await api.post(`orders/${orderId}/payments`, {});
      openGateway(response.data.data.transaction_code);
    } catch (err) {
      toast.error(apiError(err));
      setBusy(false);
    }
  };

  if (error) return <Alert variant="light" className="small mb-0">{error}</Alert>;
  if (!data) return <div className="small text-muted"><Spinner animation="border" size="sm" /> Đang tải giao dịch…</div>;
  if (data.payment_method !== 'SIMULATED') return null;

  const pending = data.attempts.find(item => item.status === 'PENDING');
  const waiting = data.order_status === 'PENDING_PAYMENT' && data.payment_status !== 'PAID';

  return (
    <section className="checkout-card mt-4 no-print">
      <h4>Thanh toán online (mô phỏng)</h4>
      <p className="small text-muted">Cổng thanh toán mô phỏng cho đồ án, không chuyển tiền thật. Số tiền: <strong>{money(data.total_amount)}</strong></p>

      {isCustomer && waiting && !pending && (
        <Button variant="dark" className="w-100 mb-3" disabled={busy}
          onClick={startPayment}>
          {data.payment_status === 'FAILED' ? 'Thử thanh toán lại' : 'Thanh toán ngay'}
        </Button>
      )}
      {isCustomer && pending && (
        <Alert variant="warning" className="small">
          Phiên <strong>{pending.transaction_code}</strong> chưa hoàn tất.
          <div className="d-flex gap-2 mt-2">
            <Button size="sm" variant="dark" disabled={busy} onClick={() => openGateway(pending.transaction_code)}>Tiếp tục thanh toán</Button>
            <Button size="sm" variant="outline-dark" disabled={busy} onClick={() => run(load)}>Kiểm tra lại</Button>
          </div>
        </Alert>
      )}

      {!isCustomer && pending && (
        <Alert variant="warning" className="small">
          <div>Phiên <strong>{pending.transaction_code}</strong> đang chờ. Khách chưa hoàn tất trên cổng. Bạn có thể đóng vai cổng thanh toán:</div>
          <div className="d-flex gap-2 mt-2">
            <Button size="sm" variant="dark" disabled={busy}
              onClick={() => run(() => api.post(`management/orders/${orderId}/simulate-payment`, { transaction_code: pending.transaction_code, status: 'SUCCESS' }), 'Đã ghi nhận thanh toán thành công')}>
              Thành công
            </Button>
            <Button size="sm" variant="outline-danger" disabled={busy}
              onClick={() => run(() => api.post(`management/orders/${orderId}/simulate-payment`, { transaction_code: pending.transaction_code, status: 'FAILED' }), 'Đã ghi nhận thanh toán thất bại')}>
              Thất bại
            </Button>
          </div>
        </Alert>
      )}
      {!isCustomer && waiting && !pending && (
        <p className="small text-muted">Khách chưa tạo phiên thanh toán.</p>
      )}

      <PaymentHistory attempts={data.attempts} />
    </section>
  );
};

export default OrderPayment;
