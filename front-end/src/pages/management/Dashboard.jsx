import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col, Card, Alert, Table, Spinner, ButtonGroup, Button } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useAuth } from '../../hooks/useAuth';
import { money, orderStatus } from '../../utils/format';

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
  ['day', 'Theo ngày', '30 ngày gần nhất'],
  ['month', 'Theo tháng', '12 tháng gần nhất'],
  ['year', 'Theo năm', 'Tất cả các năm'],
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
          <small className="text-muted">{note}, đơn đã hoàn thành, tính theo ngày đặt. Tổng: {money(total)}</small>
        </div>
        <ButtonGroup size="sm" aria-label="Chọn kỳ thống kê">
          {PERIODS.map(([key, label]) => (
            <Button key={key} variant={period === key ? 'dark' : 'outline-dark'} onClick={() => onChange(key)}>
              {label}
            </Button>
          ))}
        </ButtonGroup>
      </div>
      {loading ? (
        <div className="text-muted"><Spinner animation="border" size="sm" /> Đang tải…</div>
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
                  <div className="revenue-bar" style={{ width: `${max ? (Number(row.revenue) / max) * 100 : 0}%` }} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : (
        <p className="text-muted mb-0">Chưa có đơn hoàn thành trong khoảng này.</p>
      )}
    </Card>
  );
};

const Dashboard = () => {
  const [period, setPeriod] = useState('day');
  const [result, setResult] = useState({ period: null, data: null });
  const [error, setError] = useState('');
  const data = result.data;
  const periodLoading = result.period !== period;

  useEffect(() => {
    let active = true;
    api
      .get('management/dashboard', { params: { period } })
      .then((response) => { if (active) setResult({ period, data: response.data.data }); })
      .catch((err) => { if (active) setError(apiError(err)); });
    return () => { active = false; };
  }, [period]);

  const stats = data
    ? [
        ['Tổng đơn hàng', data.total_orders],
        ['Doanh thu đã hoàn thành', money(data.revenue || 0)],
        ['Sản phẩm', data.total_products],
        ['Sản phẩm đã bán', data.products_sold],
        [`Sắp hết hàng (≤${data.low_stock_threshold ?? 5})`, data.low_stock],
        ['Hết hàng', data.out_of_stock],
        ['Khách hàng', data.total_customers],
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

          <RevenueByPeriod period={period} series={data.revenue_series || []} loading={periodLoading}
            onChange={setPeriod} />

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
                            <Link to={`/products/${item.product_id}`}>{item.product_name}</Link>
                          </td>
                          <td className="text-end">{item.sold}</td>
                          <td className="text-end">{money(item.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ) : (
                  <p className="text-muted mb-0">Chưa có dữ liệu đơn hoàn thành.</p>
                )}
              </Card>
            </Col>
          </Row>

          <Card className="p-4 mt-4">
            <h4>Sắp hết hàng</h4>
            {data.low_stock_items.length ? (
              <Table size="sm" responsive className="mb-0">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Sản phẩm</th>
                    <th className="text-end">Tồn kho</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.low_stock_items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.sku}</td>
                      <td>{item.name}</td>
                      <td className={`text-end fw-bold ${item.stock_quantity === 0 ? 'text-danger' : ''}`}>
                        {item.stock_quantity === 0 ? 'Hết hàng' : item.stock_quantity}
                      </td>
                      <td className="text-end">
                        <Link to={`/management/products/${item.id}/assets`}>Nhập thêm</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="text-muted mb-0">Không có sản phẩm nào sắp hết hàng.</p>
            )}
          </Card>

          <Card className="p-4 mt-4">
            <h4>Sản phẩm hết hàng</h4>
            {data.out_of_stock_items?.length ? (
              <Table size="sm" responsive className="mb-0">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Sản phẩm</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {data.out_of_stock_items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.sku}</td>
                      <td>{item.name}</td>
                      <td className="text-end">
                        <Link to={`/management/products/${item.id}/assets`}>Nhập thêm</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <p className="text-muted mb-0">Không có sản phẩm nào hết hàng.</p>
            )}
          </Card>
        </>
      )}
    </Container>
  );
};

export default Dashboard;
