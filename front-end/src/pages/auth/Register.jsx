import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Form, Button, Alert, Spinner } from "react-bootstrap";

import { useAuth } from "../../context/AuthContext";
import { apiError } from "../../utils/axiosClient";
import AuthLayout from "../../component/auth/AuthLayout";

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [data, setData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const change = (e) => {
    setData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;

    if (data.password !== data.confirm) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }

    setBusy(true);
    setError("");

    try {
      await register(data);

      navigate("/login", {
        replace: true,
        state: {
          notice: "Đăng ký thành công! Hãy đăng nhập.",
        },
      });
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout variant="register">
      <section className="tv-auth__card">
        <div className="tv-auth__card-top">
          <span className="tv-auth__eyebrow">BECOME A MEMBER</span>
          <span className="tv-auth__line" />
        </div>

        <h1>
          Join the club<span>.</span>
        </h1>

        <p className="tv-auth__subtitle">
          Tạo tài khoản và bắt đầu khám phá thế giới thời trang TV Studio.
        </p>

        {error && <Alert variant="danger">{error}</Alert>}

        <Form onSubmit={submit}>
          <div className="tv-auth__form-grid">
            <Form.Group>
              <Form.Label>HỌ VÀ TÊN</Form.Label>
              <Form.Control
                type="text"
                name="name"
                placeholder="Nguyễn Văn A"
                value={data.name}
                onChange={change}
                autoComplete="name"
                required
              />
            </Form.Group>

            <Form.Group>
              <Form.Label>SỐ ĐIỆN THOẠI</Form.Label>
              <Form.Control
                type="tel"
                name="phone"
                placeholder="09xxxxxxxx"
                value={data.phone}
                onChange={change}
                autoComplete="tel"
                required
              />
            </Form.Group>
          </div>

          <Form.Group className="mb-3">
            <Form.Label>EMAIL ADDRESS</Form.Label>
            <Form.Control
              type="email"
              name="email"
              placeholder="you@example.com"
              value={data.email}
              onChange={change}
              autoComplete="email"
              required
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>MẬT KHẨU</Form.Label>
            <div className="tv-auth__password">
              <Form.Control
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Tối thiểu 8 ký tự"
                value={data.password}
                onChange={change}
                autoComplete="new-password"
                minLength={8}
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

          <Form.Group className="mb-4">
            <Form.Label>XÁC NHẬN MẬT KHẨU</Form.Label>
            <Form.Control
              type={showPassword ? "text" : "password"}
              name="confirm"
              placeholder="Nhập lại mật khẩu"
              value={data.confirm}
              onChange={change}
              autoComplete="new-password"
              required
            />
          </Form.Group>

          <Button type="submit" className="tv-auth__submit" disabled={busy}>
            {busy ? (
              <>
                <Spinner size="sm" className="me-2" />
                ĐANG XỬ LÝ...
              </>
            ) : (
              <>
                TẠO TÀI KHOẢN <span>↗</span>
              </>
            )}
          </Button>
        </Form>

        <p className="tv-auth__bottom mt-4">
          Đã là thành viên?
          <Link to="/login"> Đăng nhập →</Link>
        </p>

        <Link to="/" className="tv-auth__back">
          ← Quay về trang chủ
        </Link>
      </section>
    </AuthLayout>
  );
};

export default Register;
