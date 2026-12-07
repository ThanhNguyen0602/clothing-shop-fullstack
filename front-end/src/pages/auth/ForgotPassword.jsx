import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import AuthLayout from '../../component/auth/AuthLayout';

// Bước 1: nhập email để nhận liên kết đặt lại mật khẩu.
// Đồ án chưa có máy chủ email: khi chạy ở môi trường phát triển, server trả kèm token
// để mở thẳng trang đặt lại mật khẩu.
const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await api.post('auth/forgot-password', { email: email.trim() });
      setResult(response.data);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const token = result?.data?.resetToken;

  return (
    <AuthLayout variant="login">
      <section className="tv-auth__card">
        <title>Quên mật khẩu | TV Studio</title>
        <h1>Quên mật khẩu<span>.</span></h1>
        <p className="tv-auth__subtitle">Nhập email đã đăng ký, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu.</p>

        {error && <Alert variant="danger">{error}</Alert>}
        {result ? (
          <Alert variant="success">
            {result.message}
            {token && (
              <div className="mt-2 small">
                Chế độ demo (chưa có máy chủ email):{' '}
                <Link to={`/reset-password?token=${token}`}>mở trang đặt lại mật khẩu</Link>
              </div>
            )}
          </Alert>
        ) : (
          <Form onSubmit={submit}>
            <Form.Group className="mb-4">
              <Form.Label>Email</Form.Label>
              <Form.Control type="email" required autoComplete="email" placeholder="you@example.com"
                value={email} onChange={event => setEmail(event.target.value)} />
            </Form.Group>
            <Button type="submit" className="tv-auth__submit" disabled={busy}>
              {busy ? <><Spinner size="sm" className="me-2" />Đang gửi…</> : 'Gửi hướng dẫn'}
            </Button>
          </Form>
        )}

        <Link to="/login" className="tv-auth__back">← Quay lại đăng nhập</Link>
      </section>
    </AuthLayout>
  );
};

export default ForgotPassword;
