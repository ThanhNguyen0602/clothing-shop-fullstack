import { BrowserRouter, Route, Routes, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import { CatalogProvider } from './context/CatalogContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './component/ProtectedRoute';
import PublicLayout from './layout/PublicLayout';
import HomePage from './pages/home/HomePage';
import ProductList from './pages/products/ProductList';
import CollectionPage from './pages/products/CollectionPage';
import ProductDetails from './pages/products/ProductDetails';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import Profile from './pages/account/Profile';
import Cart from './pages/cart/Cart';
import Checkout from './pages/cart/Checkout';
import Orders from './pages/orders/Orders';
import OrderDetails from './pages/orders/OrderDetails';
import OrderSuccess from './pages/orders/OrderSuccess';
import Dashboard from './pages/management/Dashboard';
import ManageSettings from './pages/management/ManageSettings';
import ProductAssets from './pages/management/ProductAssets';
import ManageProducts from './pages/management/ManageProducts';
import ManageCategories from './pages/management/ManageCategories';
import ManageOrders from './pages/management/ManageOrders';
import ManageReviews from './pages/management/ManageReviews';
import ManageUsers from './pages/management/ManageUsers';
import ManageBanners from './pages/management/ManageBanners';
import InfoPage from './pages/info/InfoPage';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import ManageCoupons from './pages/management/ManageCoupons';
import AuditLogs from './pages/management/AuditLogs';

const guard = (component, roles) => <ProtectedRoute roles={roles}>{component}</ProtectedRoute>;
const staff = ['admin', 'manager'];
const customer = ['customer'];
const staticPages = ['about', 'contact', 'faq', 'shipping', 'returns', 'privacy', 'terms'];

const StatusPage = ({ code, title, text }) => (
  <div className="empty-state status-page">
    <span>{code}</span>
    <h2>{title}</h2>
    <p>{text}</p>
    <Link to="/" className="btn btn-dark">Về trang chủ</Link>
  </div>
);

const App = () => (
  <AuthProvider>
    <SettingsProvider>
      <CatalogProvider>
        <CartProvider>
          <BrowserRouter>
            <ToastProvider>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route element={<PublicLayout />} path="/">
                  <Route index element={<HomePage />} />
                  <Route path="products" element={<ProductList />} />
                  <Route path="products/:id" element={<ProductDetails />} />
                  <Route path="collections/:slug" element={<CollectionPage />} />
                  <Route path="profile" element={guard(<Profile />)} />
                  <Route path="cart" element={guard(<Cart />, customer)} />
                  <Route path="checkout" element={guard(<Checkout />, customer)} />
                  <Route path="order-success/:id" element={guard(<OrderSuccess />, customer)} />
                  <Route path="orders" element={guard(<Orders />, customer)} />
                  <Route path="orders/:id" element={guard(<OrderDetails />, [...customer, ...staff])} />
                  <Route path="management" element={guard(<Dashboard />, staff)} />
                  <Route path="management/products" element={guard(<ManageProducts />, staff)} />
                  <Route path="management/products/:id/assets" element={guard(<ProductAssets />, staff)} />
                  <Route path="management/categories" element={guard(<ManageCategories />, staff)} />
                  <Route path="management/orders" element={guard(<ManageOrders />, staff)} />
                  <Route path="management/reviews" element={guard(<ManageReviews />, staff)} />
                  <Route path="management/banners" element={guard(<ManageBanners />, staff)} />
                  <Route path="management/coupons" element={guard(<ManageCoupons />, staff)} />
                  <Route path="management/users" element={guard(<ManageUsers />, ['admin'])} />
                  <Route path="management/audit-logs" element={guard(<AuditLogs />, ['admin'])} />
                  <Route path="management/settings" element={guard(<ManageSettings />, ['admin'])} />
                  {staticPages.map(type => <Route key={type} path={type} element={<InfoPage type={type} />} />)}
                  <Route path="403" element={<StatusPage code="403" title="Không có quyền truy cập" text="Tài khoản của bạn không được phép xem trang này." />} />
                  <Route path="*" element={<StatusPage code="404" title="Không tìm thấy trang" text="Trang bạn tìm có thể đã bị di chuyển hoặc không tồn tại." />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </ToastProvider>
          </BrowserRouter>
        </CartProvider>
      </CatalogProvider>
    </SettingsProvider>
  </AuthProvider>
);

export default App;
