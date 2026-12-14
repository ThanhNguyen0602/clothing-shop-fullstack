import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Route,
  Routes,
  Navigate,
  Link,
  useLocation,
} from "react-router-dom";
import { Spinner } from "react-bootstrap";
import { AuthProvider } from "./context/AuthContext";
import { SettingsProvider } from "./context/SettingsContext";
import { CatalogProvider } from "./context/CatalogContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import ProtectedRoute from "./component/ProtectedRoute";
import PublicLayout from "./layout/PublicLayout";
import HomePage from "./pages/home/HomePage";
import ProductList from "./pages/products/ProductList";
import CollectionPage from "./pages/products/CollectionPage";
import ProductDetails from "./pages/products/ProductDetails";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Profile from "./pages/account/Profile";
import Cart from "./pages/cart/Cart";
import Checkout from "./pages/cart/Checkout";
import Orders from "./pages/orders/Orders";
import OrderDetails from "./pages/orders/OrderDetails";
import OrderSuccess from "./pages/orders/OrderSuccess";
import PaymentGateway from "./pages/payments/PaymentGateway";
import PaymentResult from "./pages/payments/PaymentResult";
import InfoPage from "./pages/info/InfoPage";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

// Khu quản trị chỉ Manager/Admin dùng: tải riêng (code splitting) để khách không tải phần này.
const Dashboard = lazy(() => import("./pages/management/Dashboard"));
const ManageSettings = lazy(() => import("./pages/management/ManageSettings"));
const ProductAssets = lazy(() => import("./pages/management/ProductAssets"));
const ManageProducts = lazy(() => import("./pages/management/ManageProducts"));
const ManageCategories = lazy(
  () => import("./pages/management/ManageCategories"),
);
const ManageOrders = lazy(() => import("./pages/management/ManageOrders"));
const ManageReviews = lazy(() => import("./pages/management/ManageReviews"));
const ManageUsers = lazy(() => import("./pages/management/ManageUsers"));
const ManageBanners = lazy(() => import("./pages/management/ManageBanners"));
const ManageCoupons = lazy(() => import("./pages/management/ManageCoupons"));
const AuditLogs = lazy(() => import("./pages/management/AuditLogs"));

const guard = (component, roles) => (
  <ProtectedRoute roles={roles}>{component}</ProtectedRoute>
);
const staff = ["admin", "manager"];
const customer = ["customer"];
const staticPages = [
  "about",
  "contact",
  "faq",
  "shipping",
  "returns",
  "privacy",
  "terms",
];

const StatusPage = ({ code, title, text }) => (
  <div className="empty-state status-page">
    <span>{code}</span>
    <h2>{title}</h2>
    <p>{text}</p>
    <Link to="/" className="btn btn-dark">
      Về trang chủ
    </Link>
  </div>
);

// Đường dẫn theo kế hoạch (/manager, /admin) dẫn về khu quản trị chung /management.
const LegacyAdminRedirect = ({ from, fallback }) => {
  const { pathname, search } = useLocation();
  const rest = pathname.slice(from.length).replace(/^\/+/, "");
  return (
    <Navigate to={rest ? `/management/${rest}${search}` : fallback} replace />
  );
};

const Loading = () => (
  <div className="text-center py-5">
    <Spinner animation="border" size="sm" /> Đang tải…
  </div>
);

const App = () => (
  <AuthProvider>
    <SettingsProvider>
      <CatalogProvider>
        <CartProvider>
          <BrowserRouter>
            <ToastProvider>
              <Suspense fallback={<Loading />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route element={<PublicLayout />} path="/">
                    <Route index element={<HomePage />} />
                    <Route path="products" element={<ProductList />} />
                    <Route path="products/:id" element={<ProductDetails />} />
                    <Route
                      path="collections/:slug"
                      element={<CollectionPage />}
                    />
                    <Route path="profile" element={guard(<Profile />)} />
                    <Route path="cart" element={guard(<Cart />, customer)} />
                    <Route
                      path="checkout"
                      element={guard(<Checkout />, customer)}
                    />
                    <Route
                      path="order-success/:id"
                      element={guard(<OrderSuccess />, customer)}
                    />
                    <Route
                      path="payment-gateway/:orderId"
                      element={guard(<PaymentGateway />, customer)}
                    />
                    <Route
                      path="payment-result"
                      element={guard(<PaymentResult />, customer)}
                    />
                    <Route
                      path="orders"
                      element={guard(<Orders />, customer)}
                    />
                    <Route
                      path="orders/:id"
                      element={guard(<OrderDetails />, [...customer, ...staff])}
                    />
                    <Route
                      path="management"
                      element={guard(<Dashboard />, staff)}
                    />
                    <Route
                      path="management/products"
                      element={guard(<ManageProducts />, staff)}
                    />
                    <Route
                      path="management/products/:id/assets"
                      element={guard(<ProductAssets />, staff)}
                    />
                    <Route
                      path="management/categories"
                      element={guard(<ManageCategories />, staff)}
                    />
                    <Route
                      path="management/orders"
                      element={guard(<ManageOrders />, staff)}
                    />
                    <Route
                      path="management/reviews"
                      element={guard(<ManageReviews />, staff)}
                    />
                    <Route
                      path="management/banners"
                      element={guard(<ManageBanners />, staff)}
                    />
                    <Route
                      path="management/coupons"
                      element={guard(<ManageCoupons />, staff)}
                    />
                    <Route
                      path="management/users"
                      element={guard(<ManageUsers />, ["admin"])}
                    />
                    <Route
                      path="management/audit-logs"
                      element={guard(<AuditLogs />, ["admin"])}
                    />
                    <Route
                      path="management/settings"
                      element={guard(<ManageSettings />, ["admin"])}
                    />
                    <Route
                      path="manager/*"
                      element={
                        <LegacyAdminRedirect
                          from="/manager"
                          fallback="/management"
                        />
                      }
                    />
                    <Route
                      path="admin/*"
                      element={
                        <LegacyAdminRedirect
                          from="/admin"
                          fallback="/management/users"
                        />
                      }
                    />
                    {staticPages.map((type) => (
                      <Route
                        key={type}
                        path={type}
                        element={<InfoPage type={type} />}
                      />
                    ))}
                    <Route
                      path="403"
                      element={
                        <StatusPage
                          code="403"
                          title="Không có quyền truy cập"
                          text="Tài khoản của bạn không được phép xem trang này."
                        />
                      }
                    />
                    <Route
                      path="*"
                      element={
                        <StatusPage
                          code="404"
                          title="Không tìm thấy trang"
                          text="Trang bạn tìm có thể đã bị di chuyển hoặc không tồn tại."
                        />
                      }
                    />
                  </Route>
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </ToastProvider>
          </BrowserRouter>
        </CartProvider>
      </CatalogProvider>
    </SettingsProvider>
  </AuthProvider>
);

export default App;
