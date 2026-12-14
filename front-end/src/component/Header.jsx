import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Dropdown } from "react-bootstrap";
import { useAuth } from "../hooks/useAuth";
import { useSettings } from "../hooks/useSettings";
import { useCart } from "../hooks/useCart";
import { useToast } from "../hooks/useToast";
import { SearchIcon, CartIcon, UserIcon } from "./Icons";

const Header = () => {
  const [keyword, setKeyword] = useState("");
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isManager } = useAuth();
  const { settings } = useSettings();
  const { count } = useCart();
  const toast = useToast();
  const isCustomer = user?.role === "customer";

  // URL đổi thì ô tìm kiếm hiện lại từ khóa trên URL (cập nhật state ngay khi render, không cần effect).
  const urlKeyword =
    location.pathname === "/products"
      ? new URLSearchParams(location.search).get("search") || ""
      : "";
  const [syncedKeyword, setSyncedKeyword] = useState(null);
  if (syncedKeyword !== urlKeyword) {
    setSyncedKeyword(urlKeyword);
    setKeyword(urlKeyword);
  }

  const search = (event) => {
    event.preventDefault();
    const text = keyword.trim();
    navigate(`/products${text ? `?search=${encodeURIComponent(text)}` : ""}`);
  };

  const signOut = async () => {
    await logout();
    toast.info("Bạn đã đăng xuất");
    navigate("/");
  };

  return (
    <header className="site-header">
      <Link to="/" className="shop-logo">
        <img src="/images/tv-logo.png" alt="TV Studio Logo" />
        <span>{settings.shop_name || "TV STUDIO"}</span>
      </Link>

      <form onSubmit={search} className="search-box" role="search">
        <input
          aria-label="Tìm sản phẩm"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          placeholder="Tìm áo, quần, thương hiệu..."
        />
        <button className="search-btn" type="submit" aria-label="Tìm kiếm">
          <SearchIcon size={18} />
        </button>
      </form>

      <nav className="header-auth" aria-label="Tài khoản">
        {!user ? (
          <>
            <Link to="/login" className="auth-link">
              Đăng nhập
            </Link>
            <Link to="/register" className="auth-register">
              Đăng ký
            </Link>
          </>
        ) : (
          <Dropdown align="end" className="account-menu">
            <Dropdown.Toggle
              variant="link"
              className="account-menu__toggle"
              id="account-menu"
            >
              <UserIcon size={18} />
              <span>Xin chào, {user.name?.split(" ").at(-1)}</span>
            </Dropdown.Toggle>
            <Dropdown.Menu className="account-menu__list">
              <Dropdown.Header>
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </Dropdown.Header>
              <Dropdown.Item as={Link} to="/profile">
                Tài khoản của tôi
              </Dropdown.Item>
              {isCustomer && (
                <Dropdown.Item as={Link} to="/orders">
                  Đơn hàng của tôi
                </Dropdown.Item>
              )}
              {isCustomer && (
                <Dropdown.Item as={Link} to="/cart">
                  Giỏ hàng
                </Dropdown.Item>
              )}
              {isManager && (
                <Dropdown.Item as={Link} to="/management">
                  Trang quản lý
                </Dropdown.Item>
              )}
              <Dropdown.Divider />
              <Dropdown.Item as="button" onClick={signOut}>
                Đăng xuất
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        )}

        {/* Staff không mua hàng nên không hiện giỏ. */}
        {(!user || isCustomer) && (
          <Link
            className="cart-link"
            to="/cart"
            aria-label={`Giỏ hàng, ${count} sản phẩm`}
          >
            <CartIcon size={22} />
            {count > 0 && (
              <span className="cart-link__badge">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
        )}
      </nav>
    </header>
  );
};

export default Header;
