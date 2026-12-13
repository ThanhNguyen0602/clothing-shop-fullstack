import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Button, Container, Spinner } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { money } from '../../utils/format';
import './Payment.css';

// Cổng thanh toán mô phỏng (TV Pay): khách tự xác nhận hoặc hủy thanh toán.
// Cổng trả kết quả kèm chữ ký; trang kết quả gửi về server để xác minh rồi mới cập nhật đơn.
const PaymentGateway = () => {
  const { orderId } = useParams();
  const [params] = useSearchParams();
  const code = params.get('code') || '';
  const navigate = useNavigate();
  const [result, setResult] = useState({ key: null, attempt: null, error: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const key = `${orderId}#${code}`;
  const loading = result.key !== key;

  useEffect(() => {
    let active = true;
    api.get(`orders/${orderId}/payments`)
      .then(response => {
        const attempt = response.data.data.attempts.find(item => item.transaction_code === code);
        const problem = !attempt ? 'Không tìm thấy giao dịch.'
          : attempt.status !== 'PENDING' ? 'Giao dịch này đã kết thúc.' : '';
        if (active) setResult({ key, attempt, error: problem });
      })
      .catch(err => { if (active) setResult({ key, attempt: null, error: apiError(err) }); });
    return () => { active = false; };
  }, [orderId, code, key]);

  const pay = async status => {
    setBusy(true);
    setError('');
    try {
      const response = await api.post(`orders/${orderId}/payments/gateway`, { transaction_code: code, status });
      const data = response.data.data;
      const query = new URLSearchParams({
        order_id: String(data.order_id),
        transaction_code: data.transaction_code,
        status: data.status,
        signature: data.signature,
      });
      navigate(`/payment-result?${query}`, { replace: true });
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  };

  return (
    <Container className="payment-page py-5">
      <title>Cổng thanh toán TV Pay | TV Studio</title>
      <div className="payment-card">
        <div className="payment-card__brand">
          <strong>TV Pay</strong>
          <span>Cổng thanh toán mô phỏng · không trừ tiền thật</span>
        </div>

        {loading ? (
          <div className="text-center py-4"><Spinner animation="border" size="sm" /> Đang mở cổng thanh toán…</div>
        ) : result.error ? (
          <>
            <Alert variant="warning">{result.error}</Alert>
            <Link to={`/orders/${orderId}`} className="btn btn-dark w-100">Về chi tiết đơn #{orderId}</Link>
          </>
        ) : (
          <>
            <dl className="payment-card__info">
              <div><dt>Đơn hàng</dt><dd>#{orderId}</dd></div>
              <div><dt>Mã giao dịch</dt><dd className="text-break">{code}</dd></div>
              <div><dt>Số tiền</dt><dd className="payment-card__amount">{money(result.attempt.amount)}</dd></div>
            </dl>
            {error && <Alert variant="danger">{error}</Alert>}
            <Button variant="dark" size="lg" className="w-100" disabled={busy} onClick={() => pay('SUCCESS')}>
              {busy ? 'Đang xử lý…' : 'Xác nhận thanh toán'}
            </Button>
            <Button variant="outline-danger" className="w-100 mt-2" disabled={busy} onClick={() => pay('FAILED')}>
              Hủy thanh toán (giả lập thất bại)
            </Button>
          </>
        )}
      </div>
    </Container>
  );
};

export default PaymentGateway;
