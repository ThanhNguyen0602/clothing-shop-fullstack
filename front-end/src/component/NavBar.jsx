import { useEffect, useRef, useState } from 'react';
import { Navbar as BootstrapNavbar, Nav, Container } from 'react-bootstrap';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useCatalog } from '../hooks/useCatalog';
import { SHOP_SHORTCUTS, collectionUrl } from '../config/catalog';
import { ChevronDown } from './Icons';

// Mega menu cho một nhóm hàng: danh mục con + lối tắt mua sắm + ô khuyến mãi.
const MegaMenu = ({ collection, onNavigate }) => (
  <div className="mega-menu" role="menu" aria-label={`Danh mục ${collection.label}`}>
    <div className="mega-menu__inner">
      <div className="mega-menu__col">
        <h6>Danh mục {collection.label.toLowerCase()}</h6>
        <Link to={collectionUrl(collection.slug)} onClick={onNavigate} className="mega-menu__all">
          Tất cả {collection.label.toLowerCase()} →
        </Link>
        {collection.categories.map(category => (
          <Link key={category.id} to={collectionUrl(collection.slug, { category: category.id })} onClick={onNavigate}>
            {category.name}
          </Link>
        ))}
        {!collection.categories.length && <span className="mega-menu__empty">Đang cập nhật</span>}
      </div>

      <div className="mega-menu__col">
        <h6>Mua sắm theo</h6>
        {SHOP_SHORTCUTS.map(shortcut => (
          <Link key={shortcut.label} to={collectionUrl(collection.slug, shortcut.params)} onClick={onNavigate}>
            {shortcut.label}
          </Link>
        ))}
      </div>

      <Link to={collectionUrl(collection.slug, { onSale: 'true' })} onClick={onNavigate} className="mega-menu__promo">
        <span className="mega-menu__promo-eyebrow">TV STUDIO / {collection.label.toUpperCase()}</span>
        <strong>{collection.description}</strong>
        <span className="mega-menu__promo-cta">Xem ưu đãi {collection.label.toLowerCase()} ↗</span>
      </Link>
    </div>
  </div>
);

const Navbar = () => {
  const { collections } = useCatalog();
  const [openSlug, setOpenSlug] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const closeTimer = useRef(null);
  const location = useLocation();

  // Đổi trang thì đóng menu (cả mega menu lẫn menu mobile).
  const pageKey = location.pathname + location.search;
  const [menuPage, setMenuPage] = useState(pageKey);
  if (menuPage !== pageKey) {
    setMenuPage(pageKey);
    setOpenSlug(null);
    setExpanded(false);
  }

  useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') setOpenSlug(null); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(closeTimer.current);
    };
  }, []);

  // Trễ một chút khi rời chuột để người dùng kịp di chuột từ link xuống menu.
  const open = slug => {
    clearTimeout(closeTimer.current);
    setOpenSlug(slug);
  };
  const scheduleClose = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenSlug(null), 150);
  };
  const close = () => setOpenSlug(null);

  return (
    <BootstrapNavbar expand="lg" expanded={expanded} onToggle={setExpanded} data-bs-theme="dark" className="site-navbar">
      <Container fluid className="nav-inner">
        <BootstrapNavbar.Brand as={Link} to="/" className="nav-brand" aria-label="Trang chủ TV Studio">
          <svg className="nav-brand-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M16 3 21 6 19 11 16 9V21H8V9L5 11 3 6 8 3a4 4 0 0 0 8 0Z" />
          </svg>
          <small>EST. 2026</small>
        </BootstrapNavbar.Brand>

        <BootstrapNavbar.Toggle aria-controls="main-shop-nav" aria-label="Mở menu" />

        <BootstrapNavbar.Collapse id="main-shop-nav">
          <Nav className="nav-menu mx-lg-auto">
            <Nav.Link as={NavLink} to="/" end>Trang chủ</Nav.Link>
            <Nav.Link as={NavLink} to="/products" end>Sản phẩm</Nav.Link>

            {collections.map(collection => {
              const isOpen = openSlug === collection.slug;
              return (
                <div key={collection.slug} className={`nav-mega ${isOpen ? 'is-open' : ''}`}
                  onMouseEnter={() => open(collection.slug)} onMouseLeave={scheduleClose}
                  onFocus={() => open(collection.slug)}
                  onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) scheduleClose(); }}>
                  <div className="nav-mega__trigger">
                    <Nav.Link as={NavLink} to={collectionUrl(collection.slug)} aria-haspopup="true" aria-expanded={isOpen}>
                      {collection.label}
                    </Nav.Link>
                    {/* Trên mobile không có hover: bấm mũi tên để mở danh mục con. */}
                    <button type="button" className="nav-mega__toggle" aria-label={`Mở danh mục ${collection.label}`}
                      onClick={() => (isOpen ? close() : open(collection.slug))}>
                      <ChevronDown />
                    </button>
                  </div>
                  {isOpen && <MegaMenu collection={collection} onNavigate={close} />}
                </div>
              );
            })}
          </Nav>

          <Nav className="nav-action">
            <Nav.Link as={Link} to="/products?onSale=true" className="nav-sale">
              SALE <span>↗</span>
            </Nav.Link>
          </Nav>
        </BootstrapNavbar.Collapse>
      </Container>
    </BootstrapNavbar>
  );
};

export default Navbar;
