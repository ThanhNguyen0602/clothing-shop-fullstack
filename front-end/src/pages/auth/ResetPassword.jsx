import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import AuthLayout from '../../component/auth/AuthLayout';

// Bước 2: đặt mật khẩu mới bằng token trong liên kết (/reset-password?token=...).
const ResetPassword = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async event => {
    event.preventDefault();
    if (password !== confirm) {
      setError('Mật khẩu xác nhận không khớp');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await api.post('auth/reset-password', { token, password, confirm });
      navigate('/login', { replace: true, state: { notice: response.data.message } });
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout variant="login">
      <section className="tv-auth__card">
        <title>Đặt lại mật khẩu | TV Studio</title>
        <h1>Đặt lại mật khẩu<span>.</span></h1>
        {!/^[a-f0-9]{64}$/.test(token) ? (
          <Alert variant="warning">
            Liên kết không hợp lệ. <Link to="/forgot-password">Yêu cầu liên kết mới</Link>
          </Alert>
        ) : (
          <Form onSubmit={submit}>
            {error && <Alert variant="danger">{error}</Alert>}
            <Form.Group className="mb-3">
              <Form.Label>Mật khẩu mới</Form.Label>
              <Form.Control type="password" required minLength={8} autoComplete="new-password"
                value={password} onChange={event => setPassword(event.target.value)} />
            </Form.Group>
            <Form.Group className="mb-4">
              <Form.Label>Nhập lại mật khẩu mới</Form.Label>
              <Form.Control type="password" required minLength={8} autoComplete="new-password"
                value={confirm} onChange={event => setConfirm(event.target.value)} />
            </Form.Group>
            <Button type="submit" className="tv-auth__submit" disabled={busy}>
              {busy ? <><Spinner size="sm" className="me-2" />Đang lưu…</> : 'Đặt lại mật khẩu'}
            </Button>
          </Form>
        )}
        <Link to="/login" className="tv-auth__back">← Quay lại đăng nhập</Link>
      </section>
    </AuthLayout>
  );
};

export default ResetPassword;
