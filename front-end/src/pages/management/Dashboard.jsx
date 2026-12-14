import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Container,
  Row,
  Col,
  Card,
  Alert,
  Table,
  Spinner,
  ButtonGroup,
  Button,
  Form,
} from "react-bootstrap";
import api, { apiError } from "../../utils/axiosClient";
import { useAuth } from "../../hooks/useAuth";
import { money, orderStatus } from "../../utils/format";

// Menu khu quản trị: Manager thấy nghiệp vụ bán hàng, Admin thấy thêm quản trị hệ thống.
export const ManagementNav = () => {
  const { isAdmin } = useAuth();

  return (
    <nav className="management-nav">
      <Link to="/management/products">Sản phẩm</Link>
      <Link to="/management/categories">Danh mục</Link>
      <Link to="/management/orders">Đơn hàng</Link>
      <Link to="/management/reviews">Đánh giá</Link>
      <Link to="/management/banners">Banner</Link>
      <Link to="/management/coupons">Mã giảm giá</Link>
      {isAdmin && (
        <>
          <Link to="/management/users">Người dùng</Link>
          <Link to="/management/settings">Cấu hình</Link>
          <Link to="/management/audit-logs">Nhật ký</Link>
        </>
      )}
    </nav>
  );
};

const PERIODS = [
  ["day", "Theo ngày", "30 ngày gần nhất"],
  ["month", "Theo tháng", "12 tháng gần nhất"],
  ["year", "Theo năm", "Tất cả các năm"],
];

/** Doanh thu theo kỳ: bảng kèm thanh ngang tỉ lệ với doanh thu lớn nhất. */
const RevenueByPeriod = ({ period, series, loading, onChange }) => {
  const max = Math.max(0, ...series.map((row) => Number(row.revenue)));
  const total = series.reduce((sum, row) => sum + Number(row.revenue), 0);
  const note = PERIODS.find(([key]) => key === period)?.[2];

  return (
    <Card className="p-4 mt-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h4 className="mb-0">Doanh thu theo thời gian</h4>
          <small className="text-muted">
            {note}, đơn đã hoàn thành, tính theo ngày đặt. Tổng: {money(total)}
          </small>
        </div>
        <ButtonGroup size="sm" aria-label="Chọn kỳ thống kê">
          {PERIODS.map(([key, label]) => (
            <Button
              key={key}
              variant={period === key ? "dark" : "outline-dark"}
              onClick={() => onChange(key)}
            >
              {label}
            </Button>
          ))}
        </ButtonGroup>
      </div>
      {loading ? (
        <div className="text-muted">
          <Spinner animation="border" size="sm" /> Đang tải…
        </div>
      ) : series.length ? (
        <Table size="sm" responsive className="mb-0 revenue-table">
          <thead>
            <tr>
              <th>Kỳ</th>
              <th className="text-end">Số đơn</th>
              <th className="text-end">Doanh thu</th>
              <th className="w-50"></th>
            </tr>
          </thead>
          <tbody>
            {series.map((row) => (
              <tr key={row.period}>
                <td>{row.period}</td>
                <td className="text-end">{row.orders}</td>
                <td className="text-end fw-bold">{money(row.revenue)}</td>
                <td>
                  <div
                    className="revenue-bar"
                    style={{
                      width: `${max ? (Number(row.revenue) / max) * 100 : 0}%`,
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <p className="text-muted mb-0">
          Chưa có đơn hoàn thành trong khoảng này.
        </p>
      )}
    </Card>
  );
};

/** Một dòng sản phẩm hết hàng: chọn biến thể (nếu có), nhập số lượng rồi bấm "Nhập kho". */
const RestockRow = ({ item, onRestocked }) => {
  const [variantId, setVariantId] = useState(item.variants?.[0]?.id ?? "");
  const [quantity, setQuantity] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const blocked = item.has_variants && !item.variants.length;
  const amount = Number(quantity);
  const valid = Number.isInteger(amount) && amount >= 1 && amount <= 100000;

  const submit = async (event) => {
    event.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setMessage(null);
    try {
      await api.post(`management/products/${item.id}/restock`, {
        quantity: amount,
        variant_id: item.has_variants ? Number(variantId) : null,
      });
      setQuantity("");
      onRestocked();
    } catch (err) {
      setMessage(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <tr>
      <td>{item.sku}</td>
      <td>
        <Link to={`/management/products/${item.id}/assets`}>{item.name}</Link>
        {message && <div className="small text-danger">{message}</div>}
      </td>
      <td>
        {blocked ? (
          <small className="text-muted">
            Không có biến thể đang bán.{" "}
            <Link to={`/management/products/${item.id}/assets`}>Quản lý biến thể</Link>
          </small>
        ) : (
          <Form className="d-flex flex-wrap gap-2 justify-content-end" onSubmit={submit}>
            {item.has_variants && (
              <Form.Select
                size="sm"
                style={{ maxWidth: 180 }}
                aria-label={`Biến thể của ${item.name}`}
                value={variantId}
                onChange={(event) => setVariantId(event.target.value)}
              >
                {item.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.color} / {v.size} (còn {v.stock_quantity})
                  </option>
                ))}
              </Form.Select>
            )}
            <Form.Control
              size="sm"
              type="number"
              min={1}
              max={100000}
              step={1}
              required
              style={{ maxWidth: 140 }}
              placeholder="Số lượng cần nhập"
              aria-label={`Số lượng cần nhập cho ${item.name}`}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
            <Button size="sm" variant="dark" type="submit" disabled={!valid || saving}>
              {saving ? <Spinner animation="border" size="sm" /> : "Nhập kho"}
            </Button>
          </Form>
        )}
      </td>
    </tr>
  );
};

const OutOfStock = ({ items, onRestocked }) => (
  <Card className="p-4 mt-4">
    <h4>Sản phẩm hết hàng</h4>
    {items.length ? (
      <Table size="sm" responsive className="mb-0 align-middle">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Sản phẩm</th>
            <th className="text-end">Nhập thêm hàng</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <RestockRow key={item.id} item={item} onRestocked={onRestocked} />
          ))}
        </tbody>
      </Table>
    ) : (
      <p className="text-muted mb-0">Không có sản phẩm nào hết hàng.</p>
    )}
  </Card>
);

const Dashboard = () => {
  const [period, setPeriod] = useState("day");
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState({ period: null, data: null });
  const [error, setError] = useState("");
  const data = result.data;
  const periodLoading = result.period !== period;
  const reload = () => setReloadKey((key) => key + 1);

  useEffect(() => {
    let active = true;
    api
      .get("management/dashboard", { params: { period } })
      .then((response) => {
        if (active) setResult({ period, data: response.data.data });
      })
      .catch((err) => {
        if (active) setError(apiError(err));
      });
    return () => {
      active = false;
    };
  }, [period, reloadKey]);

  const stats = data
    ? [
        ["Tổng đơn hàng", data.total_orders],
        ["Doanh thu đã hoàn thành", money(data.revenue || 0)],
        ["Sản phẩm", data.total_products],
        ["Sản phẩm đã bán", data.products_sold],
        [`Sắp hết hàng (≤${data.low_stock_threshold ?? 5})`, data.low_stock],
        ["Hết hàng", data.out_of_stock],
        ["Khách hàng", data.total_customers],
      ]
    : [];

  return (
    <Container className="py-4">
      <title>Dashboard quản lý | TV Studio</title>
      <small className="tv-eyebrow">BACK OFFICE / TV STUDIO</small>
      <h1 className="page-title">Dashboard quản lý</h1>
      <ManagementNav />
      {error && <Alert variant="danger">{error}</Alert>}
      {!data && !error && (
        <div className="text-muted py-4">
          <Spinner animation="border" size="sm" /> Đang tải số liệu…
        </div>
      )}
      {data && (
        <>
          <Row className="g-3 mt-3">
            {stats.map(([label, value]) => (
              <Col key={label} xs={12} sm={6} lg={4}>
                <Card className="p-4 stat-card">
                  <p>{label}</p>
                  <h3>{value}</h3>
                </Card>
              </Col>
            ))}
          </Row>

          <RevenueByPeriod
            period={period}
            series={data.revenue_series || []}
            loading={periodLoading}
            onChange={setPeriod}
          />

          <Row className="g-4 mt-3">
            <Col lg={4}>
              <Card className="p-4 h-100">
                <h4>Đơn theo trạng thái</h4>
                <Table size="sm" className="mb-0">
                  <tbody>
                    {data.statuses.map((item) => (
                      <tr key={item.status}>
                        <td>{orderStatus(item.status).label}</td>
                        <td className="text-end fw-bold">{item.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>
            </Col>

            <Col lg={8}>
              <Card className="p-4 h-100">
                <h4>Sản phẩm bán chạy</h4>
                {data.top_products.length ? (
                  <Table size="sm" responsive className="mb-0">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Sản phẩm</th>
                        <th className="text-end">Đã bán</th>
                        <th className="text-end">Doanh thu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.top_products.map((item, index) => (
                        <tr key={item.product_id}>
                          <td>{index + 1}</td>
                          <td>
                            <Link to={`/products/${item.product_id}`}>
                              {item.product_name}
                            </Link>
                          </td>
                          <td className="text-end">{item.sold}</td>
                          <td className="text-end">{money(item.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ) : (
                  <p className="text-muted mb-0">
                    Chưa có dữ liệu đơn hoàn thành.
                  </p>
                )}
              </Card>
            </Col>
          </Row>

          <OutOfStock items={data.out_of_stock_items || []} onRestocked={reload} />
        </>
      )}
    </Container>
  );
};

export default Dashboard;
