import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Container, Spinner } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import './Payment.css';

const FIELDS = ['order_id', 'transaction_code', 'status', 'signature'];

// Trang nhận kết quả từ cổng: gửi nguyên tham số về server, server xác minh chữ ký
// rồi mới cập nhật trạng thái thanh toán. Kết quả hiển thị là kết quả server trả về.
const PaymentResult = () => {
  const [params] = useSearchParams();
  const query = Object.fromEntries(FIELDS.map(key => [key, params.get(key) || '']));
  const key = FIELDS.map(field => query[field]).join('|');
  const [result, setResult] = useState({ key: null, ok: false, message: '' });

  useEffect(() => {
    let active = true;
    const sent = Object.fromEntries(key.split('|').map((value, index) => [FIELDS[index], value]));
    api.get('payments/callback', { params: sent })
      .then(response => {
        const ok = response.data.data.status === 'SUCCESS';
        if (active) setResult({ key, ok, message: response.data.message });
      })
      .catch(err => { if (active) setResult({ key, ok: false, message: apiError(err) }); });
    return () => { active = false; };
  }, [key]);

  const orderId = query.order_id;

  return (
    <Container className="payment-page py-5">
      <title>Kết quả thanh toán | TV Studio</title>
      <div className="payment-card text-center">
        {result.key !== key ? (
          <div className="py-4"><Spinner animation="border" size="sm" /> Đang xác minh kết quả thanh toán…</div>
        ) : (
          <>
            <span className={`payment-result__icon ${result.ok ? 'is-ok' : 'is-fail'}`}>{result.ok ? '✓' : '!'}</span>
            <h1 className="payment-result__title">{result.ok ? 'Thanh toán thành công' : 'Thanh toán không thành công'}</h1>
            <p className="text-muted">
              {result.ok
                ? `Đơn #${orderId} đã được thanh toán và đang chờ cửa hàng xác nhận.`
                : `${result.message}. Bạn có thể thử thanh toán lại trong chi tiết đơn hàng.`}
            </p>
            {orderId && <Link to={`/orders/${orderId}`} className="btn btn-dark w-100">Xem đơn hàng #{orderId}</Link>}
            <Link to="/products" className="btn btn-outline-dark w-100 mt-2">Tiếp tục mua sắm</Link>
          </>
        )}
      </div>
    </Container>
  );
};

export default PaymentResult;
