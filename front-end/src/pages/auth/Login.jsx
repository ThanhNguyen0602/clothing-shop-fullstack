import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Form, Button, Alert, Spinner } from "react-bootstrap";

import { useAuth } from "../../context/AuthContext";
import { apiError } from "../../utils/axiosClient";
import AuthLayout from "../../component/auth/AuthLayout";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;

    setError("");
    setBusy(true);

    try {
      const user = await login(email, password);

      const destination = ["admin", "manager"].includes(user.role)
        ? "/management"
        : location.state?.from || "/";

      navigate(destination, { replace: true });
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout variant="login">
      <section className="tv-auth__card">
        <div className="tv-auth__card-top">
          <span className="tv-auth__eyebrow">MEMBER ACCESS</span>
          <span className="tv-auth__line" />
        </div>

        <h1>
          Welcome back<span>.</span>
        </h1>
        <p className="tv-auth__subtitle">
          Đăng nhập để tiếp tục hành trình phong cách cùng TV Studio.
        </p>

        {location.state?.notice && (
          <Alert variant="success">{location.state.notice}</Alert>
        )}

        {error && <Alert variant="danger">{error}</Alert>}

        <Form onSubmit={submit}>
          <Form.Group className="mb-4">
            <Form.Label>EMAIL ADDRESS</Form.Label>
            <Form.Control
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>PASSWORD</Form.Label>

            <div className="tv-auth__password">
              <Form.Control
                type={showPassword ? "text" : "password"}
                placeholder="Nhập mật khẩu của bạn"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="tv-auth__toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "ẨN" : "HIỆN"}
              </button>
            </div>
          </Form.Group>

          <p className="text-end small mb-3">
            <Link to="/forgot-password">Quên mật khẩu?</Link>
          </p>

          <Button type="submit" className="tv-auth__submit" disabled={busy}>
            {busy ? (
              <>
                <Spinner size="sm" className="me-2" />
                ĐANG ĐĂNG NHẬP...
              </>
            ) : (
              <>
                ĐĂNG NHẬP <span>↗</span>
              </>
            )}
          </Button>
        </Form>

        <div className="tv-auth__separator">
          <span>NEW TO TV STUDIO?</span>
        </div>

        <p className="tv-auth__bottom">
          Chưa có tài khoản?
          <Link to="/register"> Tạo tài khoản ngay →</Link>
        </p>

        <Link to="/" className="tv-auth__back">
          ← Quay về trang chủ
        </Link>
      </section>
    </AuthLayout>
  );
};

export default Login;
