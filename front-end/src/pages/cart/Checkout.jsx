import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Alert,
  Spinner,
} from "react-bootstrap";
import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";
import api, { apiError, imageSrc } from "../../utils/axiosClient";
import { money, shippingFee, PAYMENT_METHOD } from "../../utils/format";
import { useSettings } from "../../hooks/useSettings";
import {
  readCheckoutSelection,
  pickCheckoutItems,
  clearCheckoutSelection,
} from "../../utils/checkoutSelection";

const PHONE = /^0\d{9,10}$/;

const Checkout = () => {
  const { user } = useAuth();
  const { items: cartItems, refreshCart } = useCart();
  // Chỉ thanh toán các dòng đã chọn ở trang giỏ hàng.
  const [selection] = useState(readCheckoutSelection);
  const items = pickCheckoutItems(cartItems, selection);
  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
    0,
  );
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [validated, setValidated] = useState(false);
  // Mã giảm giá: server kiểm tra trước (xem số tiền giảm) và tính lại khi tạo đơn.
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [methods, setMethods] = useState(Object.keys(PAYMENT_METHOD));
  const [form, setForm] = useState({
    receiver_name: user?.name || "",
    receiver_phone: user?.phone || "",
    shipping_address: "",
    payment_method: "cod",
    note: "",
  });

  const fillAddress = (address) =>
    setForm((current) => ({
      ...current,
      receiver_name: address.recipient_name || current.receiver_name,
      receiver_phone: address.phone || current.receiver_phone,
      shipping_address: address.address,
    }));

  useEffect(() => {
    Promise.all([
      refreshCart(),
      api
        .get("addresses")
        .then((response) => response.data.data || [])
        .catch(() => []),
      // Chỉ hiện phương thức thanh toán Admin đang bật.
      api
        .get("checkout/options")
        .then((response) => response.data.data?.payment_methods || [])
        .catch(() => null),
    ]).then(([loadedItems, saved, payments]) => {
      // Giỏ trống thì không có gì để thanh toán.
      if (!loadedItems.length) {
        navigate("/cart", { replace: true });
        return;
      }
      setAddresses(saved);
      if (payments) {
        const codes = payments.map((item) => item.code.toLowerCase());
        setMethods(codes);
        if (codes.length)
          setForm((current) =>
            codes.includes(current.payment_method)
              ? current
              : { ...current, payment_method: codes[0] },
          );
      }
      const preferred =
        saved.find((address) => Number(address.is_default)) || saved[0];
      if (preferred) {
        setAddressId(String(preferred.id));
        fillAddress(preferred);
      }
      setLoading(false);
    });
  }, [refreshCart, navigate]);

  const chooseAddress = (value) => {
    setAddressId(value);
    const address = addresses.find((item) => String(item.id) === value);
    if (address) fillAddress(address);
    else setForm((current) => ({ ...current, shipping_address: "" }));
  };

  const { shipping: rule } = useSettings();
  const shipping = shippingFee(subtotal, rule);
  // Mã chỉ còn hiệu lực khi tạm tính chưa đổi; giỏ đổi thì khách áp lại mã.
  const coupon =
    appliedCoupon && appliedCoupon.subtotal === subtotal ? appliedCoupon : null;
  const discount = coupon ? Number(coupon.discount_amount) : 0;

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponBusy(true);
    setCouponError("");
    try {
      const response = await api.post("coupons/validate", {
        code,
        subtotal: String(subtotal),
      });
      setCoupon({ ...response.data.data, subtotal });
    } catch (err) {
      setCoupon(null);
      setCouponError(apiError(err));
    } finally {
      setCouponBusy(false);
    }
  };
  const phoneInvalid =
    form.receiver_phone !== "" && !PHONE.test(form.receiver_phone);

  const submit = async (event) => {
    event.preventDefault();
    setValidated(true);
    if (
      !event.currentTarget.checkValidity() ||
      !PHONE.test(form.receiver_phone)
    )
      return;
    setBusy(true);
    setError("");
    try {
      const response = await api.post("orders", {
        ...form,
        cart_item_ids: items.map((item) => Number(item.id)),
        ...(coupon ? { coupon_code: coupon.code } : {}),
      });
      clearCheckoutSelection();
      await refreshCart();
      const order = response.data.data;
      // Thanh toán online: tạo phiên và chuyển thẳng sang cổng TV Pay mô phỏng.
      if (order.payment_method === "simulated") {
        try {
          const session = await api.post(`orders/${order.id}/payments`, {});
          const code = encodeURIComponent(session.data.data.transaction_code);
          navigate(`/payment-gateway/${order.id}?code=${code}`, {
            replace: true,
          });
          return;
        } catch {
          // Không mở được cổng (ví dụ đang tắt): về trang cảm ơn, khách thanh toán lại sau.
        }
      }
      navigate(`/order-success/${order.id}`, { replace: true });
    } catch (err) {
      setError(apiError(err));
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" /> Đang chuẩn bị đơn hàng…
      </div>
    );
  }

  return (
    <Container className="checkout-page py-4">
      <title>Thanh toán | TV Studio</title>
      <Link to="/cart" className="back-link">
        ← Quay lại giỏ hàng
      </Link>
      <h1 className="page-title mt-2">Thanh toán</h1>
      {error && <Alert variant="danger">{error}</Alert>}

      <Form
        noValidate
        validated={validated}
        onSubmit={submit}
        id="checkout-form"
      >
        <Row className="g-4">
          <Col lg={7}>
            <section className="checkout-card">
              <h4>1. Thông tin giao hàng</h4>
              {addresses.length > 0 && (
                <Form.Group className="mb-3">
                  <Form.Label>Địa chỉ đã lưu</Form.Label>
                  <Form.Select
                    value={addressId}
                    onChange={(event) => chooseAddress(event.target.value)}
                  >
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {Number(address.is_default) ? "[Mặc định] " : ""}
                        {address.recipient_name} – {address.address}
                      </option>
                    ))}
                    <option value="">+ Nhập địa chỉ khác</option>
                  </Form.Select>
                </Form.Group>
              )}
              <Row className="g-3">
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Họ tên người nhận</Form.Label>
                    <Form.Control
                      required
                      minLength={2}
                      value={form.receiver_name}
                      onChange={(event) =>
                        setForm({ ...form, receiver_name: event.target.value })
                      }
                    />
                    <Form.Control.Feedback type="invalid">
                      Vui lòng nhập họ tên người nhận.
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group>
                    <Form.Label>Số điện thoại</Form.Label>
                    <Form.Control
                      required
                      inputMode="tel"
                      value={form.receiver_phone}
                      isInvalid={
                        validated && (phoneInvalid || !form.receiver_phone)
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          receiver_phone: event.target.value.trim(),
                        })
                      }
                    />
                    <Form.Control.Feedback type="invalid">
                      Số điện thoại gồm 10–11 số, bắt đầu bằng 0.
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label>Địa chỉ giao hàng</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      required
                      minLength={5}
                      value={form.shipping_address}
                      placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành"
                      onChange={(event) =>
                        setForm({
                          ...form,
                          shipping_address: event.target.value,
                        })
                      }
                    />
                    <Form.Control.Feedback type="invalid">
                      Vui lòng nhập địa chỉ giao hàng.
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label>Ghi chú (tùy chọn)</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={2}
                      maxLength={3000}
                      value={form.note}
                      placeholder="Ví dụ: giao giờ hành chính"
                      onChange={(event) =>
                        setForm({ ...form, note: event.target.value })
                      }
                    />
                  </Form.Group>
                </Col>
              </Row>
            </section>

            <section className="checkout-card mt-4">
              <h4>2. Phương thức thanh toán</h4>
              {!methods.length && (
                <p className="text-danger small">
                  Cửa hàng đang tạm ngừng nhận thanh toán.
                </p>
              )}
              {Object.entries(PAYMENT_METHOD)
                .filter(([value]) => methods.includes(value))
                .map(([value, label]) => (
                  <label
                    key={value}
                    className={`payment-option ${form.payment_method === value ? "is-active" : ""}`}
                  >
                    <Form.Check
                      type="radio"
                      name="payment_method"
                      id={`pay-${value}`}
                      checked={form.payment_method === value}
                      onChange={() =>
                        setForm({ ...form, payment_method: value })
                      }
                    />
                    <div>
                      <strong>{label}</strong>
                      <small>
                        {value === "cod"
                          ? "Trả tiền mặt khi nhận và kiểm tra hàng."
                          : "Cổng thanh toán mô phỏng cho đồ án, không trừ tiền thật."}
                      </small>
                    </div>
                  </label>
                ))}
            </section>
          </Col>

          <Col lg={5}>
            <aside className="order-summary">
              <h4>Đơn hàng ({items.length} sản phẩm)</h4>
              <div className="checkout-items">
                {items.map((item) => (
                  <div key={item.id} className="checkout-item">
                    <div className="checkout-item__image">
                      <img
                        src={imageSrc(item.image) || "/images/tv-logo.png"}
                        alt=""
                      />
                      <span>{item.quantity}</span>
                    </div>
                    <div className="checkout-item__info">
                      <p>{item.name}</p>
                      {(item.color || item.size) && (
                        <small>
                          {[item.color, item.size].filter(Boolean).join(" / ")}
                        </small>
                      )}
                    </div>
                    <strong>{money(item.unit_price * item.quantity)}</strong>
                  </div>
                ))}
              </div>
              <hr />
              <p>
                <span>Tạm tính</span>
                <span>{money(subtotal)}</span>
              </p>
              <p>
                <span>Phí giao hàng</span>
                <span>{shipping ? money(shipping) : "Miễn phí"}</span>
              </p>
              <div className="coupon-box">
                <Form.Label htmlFor="coupon-code">Mã giảm giá</Form.Label>
                <div className="d-flex gap-2">
                  <Form.Control
                    id="coupon-code"
                    value={couponInput}
                    placeholder="Nhập mã"
                    maxLength={50}
                    isInvalid={Boolean(couponError)}
                    onChange={(event) => {
                      setCouponInput(event.target.value.toUpperCase());
                      setCouponError("");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        applyCoupon();
                      }
                    }}
                  />
                  {coupon ? (
                    <Button
                      type="button"
                      variant="outline-secondary"
                      className="text-nowrap"
                      onClick={() => {
                        setCoupon(null);
                        setCouponInput("");
                      }}
                    >
                      Bỏ mã
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline-dark"
                      className="text-nowrap"
                      disabled={couponBusy || !couponInput.trim()}
                      onClick={applyCoupon}
                    >
                      Áp dụng
                    </Button>
                  )}
                </div>
                {couponError && (
                  <small className="text-danger">{couponError}</small>
                )}
                {coupon && (
                  <small className="text-success">
                    Đã áp dụng {coupon.code}
                    {coupon.description ? `: ${coupon.description}` : ""}
                  </small>
                )}
              </div>
              {discount > 0 && (
                <p>
                  <span>Giảm giá ({coupon.code})</span>
                  <span>−{money(discount)}</span>
                </p>
              )}
              <hr />
              <p className="order-summary__total">
                <span>Tổng cộng</span>
                <span>{money(subtotal + shipping - discount)}</span>
              </p>
              <Button
                form="checkout-form"
                type="submit"
                variant="dark"
                size="lg"
                className="w-100"
                disabled={busy}
              >
                {busy ? (
                  <>
                    <Spinner size="sm" className="me-2" />
                    Đang đặt hàng…
                  </>
                ) : (
                  "Đặt hàng"
                )}
              </Button>
              <p className="order-summary__note">
                Giá và tồn kho sẽ được hệ thống kiểm tra lại khi tạo đơn.
              </p>
            </aside>
          </Col>
        </Row>
      </Form>
    </Container>
  );
};

export default Checkout;
