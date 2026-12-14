import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  Container,
  Row,
  Col,
  Button,
  Form,
  Badge,
  Spinner,
  Alert,
  Tabs,
  Tab,
  Breadcrumb,
} from "react-bootstrap";
import api, { imageSrc, apiError } from "../../utils/axiosClient";
import { useAuth } from "../../hooks/useAuth";
import { useCart } from "../../hooks/useCart";
import { useToast } from "../../hooks/useToast";
import { useCatalog } from "../../hooks/useCatalog";
import { useSettings } from "../../hooks/useSettings";
import {
  money,
  discountPercent,
  salePrice,
  shippingText,
} from "../../utils/format";
import { collectionUrl } from "../../config/catalog";
import { TruckIcon, CheckIcon } from "../../component/Icons";
import ProductReviews from "./ProductReviews";
import RelatedProducts from "./RelatedProducts";
import "../../styles/ProductDetails.css";

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { refreshCart } = useCart();
  const toast = useToast();
  const { collectionOf } = useCatalog();
  const { settings, shipping } = useSettings();

  // Kết quả tải gắn với id: đổi sang sản phẩm khác thì tự về trạng thái đang tải.
  const [result, setResult] = useState({ id: null, product: null, error: "" });
  const loading = result.id !== id;
  const product = loading ? null : result.product;
  const error = loading ? "" : result.error;
  const [selectedImage, setSelectedImage] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    api
      .get(`products/${id}`, { signal: abort.signal })
      .then((response) => {
        const data = response.data.data;
        setResult({ id, product: data, error: "" });
        setSelectedImage(data.image || data.images?.[0]?.image_url || "");
        setSelectedColor("");
        setSelectedSize("");
        setQuantity(1);
        setHint("");
      })
      .catch((err) => {
        if (err.code === "ERR_CANCELED") return;
        setResult({
          id,
          product: null,
          error:
            err.response?.status === 404
              ? "Không tìm thấy sản phẩm."
              : "Không thể tải thông tin sản phẩm.",
        });
      });
    return () => abort.abort();
  }, [id]);

  // Ảnh chính + ảnh phụ trong một bộ sưu tập, không trùng nhau.
  const gallery = useMemo(() => {
    if (!product) return [];
    const urls = [
      product.image,
      ...(product.images || []).map((image) => image.image_url),
    ].filter(Boolean);
    return [...new Set(urls)];
  }, [product]);

  if (loading) {
    return (
      <Container className="text-center py-5">
        <Spinner animation="border" />
        <p className="mt-3">Đang tải sản phẩm...</p>
      </Container>
    );
  }
  if (error || !product) {
    return (
      <Container className="py-4 text-center">
        <Alert variant="light">{error || "Không tìm thấy sản phẩm."}</Alert>
        <Link to="/products" className="btn btn-dark">
          Xem sản phẩm khác
        </Link>
      </Container>
    );
  }

  const variants = product.variants || [];
  const hasVariants = variants.length > 0;
  const colors = [...new Set(variants.map((item) => item.color))];
  const colorInStock = (color) =>
    variants.some((item) => item.color === color && Number(item.stock) > 0);
  const sizes = [
    ...new Set(
      variants
        .filter((item) => item.color === selectedColor)
        .map((item) => item.size),
    ),
  ];
  const selectedVariant = variants.find(
    (item) => item.color === selectedColor && item.size === selectedSize,
  );

  const stock = Number(
    selectedVariant?.stock ?? (hasVariants ? 0 : product.stock),
  );
  const totalStock = hasVariants
    ? variants.reduce((total, item) => total + Number(item.stock), 0)
    : Number(product.stock);

  const discount = discountPercent(product);
  const adjustment = Number(selectedVariant?.price_adjustment ?? 0);
  const finalPrice = salePrice(product) + adjustment;
  const originalPrice = Number(product.price) + adjustment;
  const collection = collectionOf(product.category_id);
  const needsVariant = hasVariants && !selectedVariant;
  const isStaff = user && user.role !== "customer";

  const chooseColor = (color) => {
    setSelectedColor(color);
    setSelectedSize("");
    setQuantity(1);
    setHint("");
  };

  const chooseSize = (size) => {
    setSelectedSize(size);
    setQuantity(1);
    setHint("");
  };

  // Thêm vào giỏ; trả về true nếu thành công. buyNow = chuyển thẳng sang thanh toán.
  const addToCart = async ({ buyNow = false } = {}) => {
    if (!user) {
      navigate("/login", { state: { from: `/products/${id}` } });
      return;
    }
    if (isStaff) {
      toast.info("Tài khoản quản lý không dùng để mua hàng.");
      return;
    }
    if (needsVariant) {
      setHint(
        selectedColor
          ? "Vui lòng chọn kích thước"
          : "Vui lòng chọn màu sắc và kích thước",
      );
      return;
    }
    if (stock <= 0) return;
    setBusy(true);
    try {
      await api.post("cart", {
        product_id: product.id,
        variant_id: selectedVariant?.id || 0,
        quantity,
      });
      await refreshCart();
      if (buyNow) navigate("/checkout");
      else
        toast.success(`Đã thêm ${quantity} × ${product.name} vào giỏ`, {
          action: { to: "/cart", label: "Xem giỏ hàng" },
        });
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container className="product-details-page py-4">
      <title>{`${product.name} | TV Studio`}</title>
      <Breadcrumb className="product-breadcrumb">
        <Breadcrumb.Item linkAs={Link} linkProps={{ to: "/" }}>
          Trang chủ
        </Breadcrumb.Item>
        {collection ? (
          <Breadcrumb.Item
            linkAs={Link}
            linkProps={{ to: collectionUrl(collection.slug) }}
          >
            {collection.title}
          </Breadcrumb.Item>
        ) : (
          <Breadcrumb.Item linkAs={Link} linkProps={{ to: "/products" }}>
            Sản phẩm
          </Breadcrumb.Item>
        )}
        {collection && product.category_name && (
          <Breadcrumb.Item
            linkAs={Link}
            linkProps={{
              to: collectionUrl(collection.slug, {
                category: product.category_id,
              }),
            }}
          >
            {product.category_name}
          </Breadcrumb.Item>
        )}
        <Breadcrumb.Item active>{product.name}</Breadcrumb.Item>
      </Breadcrumb>

      <Row className="g-4 g-lg-5">
        {/* HÌNH ẢNH */}
        <Col lg={6}>
          <div className="product-main-image">
            {selectedImage ? (
              <img src={imageSrc(selectedImage)} alt={product.name} />
            ) : (
              <div className="product-no-image">Chưa có hình ảnh</div>
            )}
            {discount > 0 && (
              <span className="product-discount-badge">-{discount}%</span>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="product-thumbnails">
              {gallery.map((url) => (
                <button
                  type="button"
                  key={url}
                  className={
                    selectedImage === url ? "thumbnail active" : "thumbnail"
                  }
                  onClick={() => setSelectedImage(url)}
                  aria-label="Xem ảnh"
                >
                  <img src={imageSrc(url)} alt="" />
                </button>
              ))}
            </div>
          )}
        </Col>

        {/* THÔNG TIN */}
        <Col lg={6}>
          <div className="product-info">
            <p className="product-category">{product.category_name}</p>
            <h1 className="product-title">{product.name}</h1>

            <div className="product-meta-line">
              {Number(product.review_count) > 0 && (
                <span>
                  ★ {product.avg_rating}{" "}
                  <small>({product.review_count} đánh giá)</small>
                </span>
              )}
              {Number(product.sold_count) > 0 && (
                <span>Đã bán {product.sold_count}</span>
              )}
              <span className="product-sku">
                Mã: {product.sku || `TV-${product.id}`}
              </span>
            </div>

            <div className="product-price">
              <span className={`current-price ${discount ? "is-sale" : ""}`}>
                {money(finalPrice)}
              </span>
              {discount > 0 && (
                <span className="old-price">{money(originalPrice)}</span>
              )}
              {discount > 0 && (
                <span className="product-save">
                  Tiết kiệm {money(originalPrice - finalPrice)}
                </span>
              )}
            </div>

            {product.short_description && (
              <p className="product-short-description">
                {product.short_description}
              </p>
            )}

            <div className="product-stock-status">
              <Badge bg={totalStock > 0 ? "success" : "secondary"}>
                {totalStock > 0 ? "Còn hàng" : "Hết hàng"}
              </Badge>
            </div>

            {hasVariants && (
              <>
                <div className="product-option">
                  <h6>
                    Màu sắc: <span>{selectedColor || "Chưa chọn"}</span>
                  </h6>
                  <div className="option-buttons">
                    {colors.map((color) => (
                      <Button
                        key={color}
                        variant={
                          selectedColor === color ? "dark" : "outline-dark"
                        }
                        disabled={!colorInStock(color)}
                        onClick={() => chooseColor(color)}
                      >
                        {color}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="product-option">
                  <h6>
                    Kích thước: <span>{selectedSize || "Chưa chọn"}</span>
                  </h6>
                  {!selectedColor ? (
                    <p className="product-option__hint">
                      Chọn màu để xem kích thước còn hàng.
                    </p>
                  ) : (
                    <div className="option-buttons">
                      {sizes.map((size) => {
                        const variant = variants.find(
                          (item) =>
                            item.color === selectedColor && item.size === size,
                        );
                        return (
                          <Button
                            key={size}
                            variant={
                              selectedSize === size ? "dark" : "outline-dark"
                            }
                            disabled={!variant || Number(variant.stock) === 0}
                            onClick={() => chooseSize(size)}
                          >
                            {size}
                          </Button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            {(selectedVariant || !hasVariants) && (
              <p className="variant-stock">
                {stock > 0
                  ? stock <= 5
                    ? `Chỉ còn ${stock} sản phẩm`
                    : `Còn ${stock} sản phẩm`
                  : "Phiên bản này đã hết hàng"}
              </p>
            )}

            <div className="product-option">
              <h6>Số lượng</h6>
              <div className="quantity-control">
                <Button
                  variant="outline-dark"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                >
                  −
                </Button>
                <Form.Control
                  type="number"
                  min={1}
                  max={Math.max(1, stock)}
                  value={quantity}
                  disabled={needsVariant || stock === 0}
                  aria-label="Số lượng"
                  onChange={(event) =>
                    setQuantity(
                      Math.max(
                        1,
                        Math.min(stock || 1, Number(event.target.value) || 1),
                      ),
                    )
                  }
                />
                <Button
                  variant="outline-dark"
                  disabled={needsVariant || quantity >= stock}
                  onClick={() =>
                    setQuantity((prev) => Math.min(stock, prev + 1))
                  }
                >
                  +
                </Button>
              </div>
            </div>

            {hint && <p className="product-option__error">{hint}</p>}

            <div className="product-actions">
              <Button
                variant="outline-dark"
                className="add-to-cart-btn"
                disabled={
                  busy || totalStock <= 0 || (!needsVariant && stock <= 0)
                }
                onClick={() => addToCart()}
              >
                {busy ? "Đang thêm…" : "Thêm vào giỏ hàng"}
              </Button>
              <Button
                variant="dark"
                className="buy-now-btn"
                disabled={
                  busy || totalStock <= 0 || (!needsVariant && stock <= 0)
                }
                onClick={() => addToCart({ buyNow: true })}
              >
                Mua ngay
              </Button>
            </div>

            <ul className="product-extra-info">
              <li>
                <TruckIcon size={18} /> {shippingText(shipping)}
              </li>
              <li>
                <CheckIcon size={18} /> Được kiểm tra hàng trước khi nhận
              </li>
              <li>
                <CheckIcon size={18} /> Hỗ trợ tư vấn chọn size
              </li>
            </ul>
          </div>
        </Col>
      </Row>

      <div className="product-description-section">
        <Tabs defaultActiveKey="description" className="product-tabs mb-4">
          <Tab eventKey="description" title="Mô tả sản phẩm">
            <p style={{ whiteSpace: "pre-line" }}>
              {product.description ||
                product.short_description ||
                "Đang cập nhật."}
            </p>
          </Tab>
          <Tab eventKey="info" title="Thông tin sản phẩm">
            <table className="product-spec">
              <tbody>
                <tr>
                  <th>Danh mục</th>
                  <td>{product.category_name || "—"}</td>
                </tr>
                <tr>
                  <th>Thương hiệu</th>
                  <td>{product.brand || "TV Studio"}</td>
                </tr>
                <tr>
                  <th>Mã sản phẩm</th>
                  <td>{product.sku || `TV-${product.id}`}</td>
                </tr>
                {hasVariants && (
                  <tr>
                    <th>Màu sắc</th>
                    <td>{colors.join(", ")}</td>
                  </tr>
                )}
                {hasVariants && (
                  <tr>
                    <th>Kích thước</th>
                    <td>
                      {[...new Set(variants.map((item) => item.size))].join(
                        ", ",
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Tab>
          <Tab eventKey="shipping" title="Giao hàng & đổi trả">
            <p style={{ whiteSpace: "pre-line" }}>
              {settings.shipping_note || shippingText(shipping)}
            </p>
            <p style={{ whiteSpace: "pre-line" }}>
              {settings.return_policy ||
                "Liên hệ cửa hàng để được hỗ trợ đổi size hoặc đổi trả."}
            </p>
          </Tab>
        </Tabs>
      </div>

      <ProductReviews productId={id} />
      <RelatedProducts categoryId={product.category_id} excludeId={id} />
    </Container>
  );
};

export default ProductDetails;
