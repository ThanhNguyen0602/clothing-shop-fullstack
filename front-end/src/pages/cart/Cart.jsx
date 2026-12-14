import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Container,
  Row,
  Col,
  Button,
  Spinner,
  ProgressBar,
  Form,
} from "react-bootstrap";
import api, { apiError, imageSrc } from "../../utils/axiosClient";
import { useCart } from "../../hooks/useCart";
import { useToast } from "../../hooks/useToast";
import { money, shippingFee } from "../../utils/format";
import { useSettings } from "../../hooks/useSettings";
import { TruckIcon } from "../../component/Icons";
import { saveCheckoutSelection } from "../../utils/checkoutSelection";

/** Thanh "mua thêm X để được miễn phí giao hàng". */
export const FreeShipProgress = ({ subtotal }) => {
  const { shipping: rule } = useSettings();
  if (!rule.fee || !rule.threshold) return null;
  const left = Math.max(0, rule.threshold - subtotal);
  return (
    <div className="freeship">
      <p>
        <TruckIcon size={18} />
        {left > 0 ? (
          <>
            Mua thêm <strong>{money(left)}</strong> để được{" "}
            <strong>miễn phí giao hàng</strong>
          </>
        ) : (
          <>
            Đơn hàng của bạn được <strong>miễn phí giao hàng</strong>
          </>
        )}
      </p>
      <ProgressBar
        now={Math.min(100, (subtotal / rule.threshold) * 100)}
        className="freeship__bar"
      />
    </div>
  );
};

/** Ô nhập số lượng: gõ trực tiếp, áp dụng khi rời ô hoặc nhấn Enter. */
const QuantityInput = ({ item, disabled, onCommit }) => {
  const [draft, setDraft] = useState(null);
  const max = Math.max(1, Number(item.available_stock) || 1);
  const commit = () => {
    if (draft === null) return;
    const value = Math.floor(Number(draft));
    setDraft(null);
    if (!Number.isFinite(value) || value === Number(item.quantity)) return;
    onCommit(Math.min(Math.max(value, 1), max));
  };
  return (
    <Form.Control
      type="number"
      size="sm"
      min={1}
      max={max}
      className="cart-item__qty-input"
      aria-label={`Số lượng ${item.name}`}
      disabled={disabled}
      value={draft ?? item.quantity}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
};

const Cart = () => {
  const navigate = useNavigate();
  const { items, refreshCart } = useCart();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  // Lưu các dòng KHÔNG chọn, để sản phẩm mới thêm vào giỏ mặc định được chọn.
  const [unselected, setUnselected] = useState(() => new Set());

  useEffect(() => {
    refreshCart().finally(() => setLoading(false));
  }, [refreshCart]);

  // Khóa dòng đang cập nhật để bấm liên tục không gửi nhiều request chồng nhau.
  const run = async (id, action, successMessage) => {
    setBusyId(id);
    try {
      await action();
      await refreshCart();
      if (successMessage) toast.success(successMessage);
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const updateQuantity = (item, quantity) =>
    run(item.id, () => api.put(`cart/${item.id}`, { quantity }));
  const remove = (item) => {
    if (!window.confirm(`Xóa "${item.name}" khỏi giỏ hàng?`)) return;
    run(
      item.id,
      () => api.delete(`cart/${item.id}`),
      "Đã xóa sản phẩm khỏi giỏ",
    );
  };

  const clearAll = () => {
    if (!window.confirm("Xóa toàn bộ sản phẩm trong giỏ hàng?")) return;
    run("all", () => api.delete("cart"), "Đã xóa toàn bộ giỏ hàng");
  };
  const toggle = (id) =>
    setUnselected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const selected = items.filter((item) => !unselected.has(item.id));
  const allSelected = selected.length === items.length;
  const toggleAll = () =>
    setUnselected(
      allSelected ? new Set(items.map((item) => item.id)) : new Set(),
    );
  const selectedSubtotal = selected.reduce(
    (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
    0,
  );
  const selectedCount = selected.reduce(
    (sum, item) => sum + Number(item.quantity),
    0,
  );

  const { shipping: rule } = useSettings();
  const shipping = shippingFee(selectedSubtotal, rule);
  const hasProblem = selected.some(
    (item) =>
      item.status !== "active" ||
      Number(item.quantity) > Number(item.available_stock),
  );
  const goCheckout = () => {
    saveCheckoutSelection(selected.map((item) => item.id));
    navigate("/checkout");
  };

  return (
    <Container className="cart-page py-4">
      <title>Giỏ hàng | TV Studio</title>
      <h1 className="page-title">
        Giỏ hàng {items.length > 0 && <small>({items.length} sản phẩm)</small>}
      </h1>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" /> Đang tải giỏ hàng…
        </div>
      ) : !items.length ? (
        <div className="empty-state">
          <h4>Giỏ hàng đang trống</h4>
          <p>Hãy thêm vài món yêu thích để bắt đầu.</p>
          <Link to="/products" className="btn btn-dark mt-2">
            Tiếp tục mua sắm
          </Link>
        </div>
      ) : (
        <Row className="g-4">
          <Col lg={8}>
            <FreeShipProgress subtotal={selectedSubtotal} />
            <div className="cart-toolbar">
              <Form.Check
                id="cart-select-all"
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                label={`Chọn tất cả (${items.length})`}
              />
              <button
                type="button"
                className="cart-item__remove"
                disabled={busyId !== null}
                onClick={clearAll}
              >
                Xóa toàn bộ giỏ hàng
              </button>
            </div>
            <div className="cart-list">
              {items.map((item) => {
                const busy = busyId === item.id;
                const unavailable =
                  item.status !== "active" || Number(item.available_stock) <= 0;
                return (
                  <article
                    key={item.id}
                    className={`cart-item ${busy ? "is-busy" : ""}`}
                  >
                    <Form.Check
                      type="checkbox"
                      className="cart-item__check"
                      id={`cart-pick-${item.id}`}
                      aria-label={`Chọn ${item.name} để thanh toán`}
                      checked={!unselected.has(item.id)}
                      onChange={() => toggle(item.id)}
                    />
                    <Link
                      to={`/products/${item.product_id}`}
                      className="cart-item__image"
                    >
                      <img
                        src={imageSrc(item.image) || "/images/tv-logo.png"}
                        alt={item.name}
                      />
                    </Link>
                    <div className="cart-item__info">
                      <Link
                        to={`/products/${item.product_id}`}
                        className="cart-item__name"
                      >
                        {item.name}
                      </Link>
                      {(item.color || item.size) && (
                        <span className="cart-item__variant">
                          Phân loại:{" "}
                          {[item.color, item.size].filter(Boolean).join(" / ")}
                        </span>
                      )}
                      <span className="cart-item__price">
                        {money(item.unit_price)}
                      </span>
                      {unavailable && (
                        <span className="cart-item__warning">
                          Sản phẩm tạm hết hàng
                        </span>
                      )}
                      {!unavailable &&
                        Number(item.quantity) >
                          Number(item.available_stock) && (
                          <span className="cart-item__warning">
                            Chỉ còn {item.available_stock} sản phẩm
                          </span>
                        )}
                    </div>
                    <div className="cart-item__qty">
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        disabled={busy || item.quantity <= 1}
                        onClick={() => updateQuantity(item, item.quantity - 1)}
                        aria-label="Giảm"
                      >
                        −
                      </Button>
                      <QuantityInput
                        item={item}
                        disabled={busy}
                        onCommit={(quantity) => updateQuantity(item, quantity)}
                      />
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        disabled={busy || item.quantity >= item.available_stock}
                        onClick={() => updateQuantity(item, item.quantity + 1)}
                        aria-label="Tăng"
                      >
                        +
                      </Button>
                    </div>
                    <div className="cart-item__total">
                      <strong>{money(item.quantity * item.unit_price)}</strong>
                      <button
                        type="button"
                        className="cart-item__remove"
                        disabled={busy}
                        onClick={() => remove(item)}
                      >
                        Xóa
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </Col>

          <Col lg={4}>
            <aside className="order-summary">
              <h4>Tóm tắt đơn hàng</h4>
              <p>
                <span>Đã chọn</span>
                <span>{selectedCount} sản phẩm</span>
              </p>
              <p>
                <span>Tạm tính</span>
                <span>{money(selectedSubtotal)}</span>
              </p>
              <p>
                <span>Phí giao hàng</span>
                <span>{shipping ? money(shipping) : "Miễn phí"}</span>
              </p>
              <hr />
              <p className="small text-muted mb-2">
                Mã giảm giá được áp dụng ở bước thanh toán.
              </p>
              <p className="order-summary__total">
                <span>Tổng cộng</span>
                <span>{money(selectedSubtotal + shipping)}</span>
              </p>
              {hasProblem && (
                <p className="cart-item__warning">
                  Vui lòng điều chỉnh hoặc bỏ chọn các sản phẩm hết hàng trước
                  khi đặt.
                </p>
              )}
              <Button
                variant="dark"
                size="lg"
                className="w-100"
                disabled={hasProblem || !selected.length}
                onClick={goCheckout}
              >
                {selected.length
                  ? `Đặt hàng (${selected.length})`
                  : "Chọn sản phẩm để đặt hàng"}
              </Button>
              <Link to="/products" className="order-summary__continue">
                ← Tiếp tục mua sắm
              </Link>
            </aside>
          </Col>
        </Row>
      )}
    </Container>
  );
};

export default Cart;
