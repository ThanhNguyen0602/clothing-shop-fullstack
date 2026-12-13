import { Link } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { Button } from 'react-bootstrap';
import { productApi } from '../../services/productApi';
import { bannerApi } from '../../services/bannerApi';
import { useCatalog } from '../../hooks/useCatalog';
import { collectionUrl } from '../../config/catalog';
import HeroSlider from '../../component/home/HeroSlider';
import ProductGrid from '../../component/catalog/ProductGrid';
import {
  ArrowRightIcon, BagIcon, ExpandIcon, ShieldCheckIcon,
} from '../../component/Icons';
import { money } from '../../utils/format';
import { useSettings } from '../../hooks/useSettings';
import './HomePage.css';

const HERO_IMAGE = 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=85';

const PERKS = [
  { key: 'delivery', Icon: BagIcon, title: ['Miễn phí', 'giao hàng'], text: rule => (rule.threshold && rule.fee ? `Cho đơn từ ${money(rule.threshold)}` : 'Xem chính sách giao hàng'), to: '/shipping' },
  { key: 'check', Icon: ShieldCheckIcon, title: ['Kiểm tra', 'trước khi nhận'], text: 'Thanh toán khi nhận hàng', to: '/faq' },
  { key: 'size', Icon: ExpandIcon, title: ['Hỗ trợ', 'đổi size'], text: 'Tư vấn chọn size miễn phí', to: '/returns' },
];

// Khối cam kết: ba dòng chữ, không ảnh, nằm cuối trang ngay trên footer.
// hm-perks--noel: giao diện Giáng sinh; hết mùa lễ thì xoá class này.
const PerkSection = () => {
  const { shipping } = useSettings();
  return (
  <section className="hm-section hm-perks hm-perks--noel" aria-labelledby="perks-title">
    <h2 id="perks-title" className="hm-title">Dịch vụ &amp; cam kết</h2>
    <ul className="hm-perks__list">
      {PERKS.map(({ key, Icon, title, text, to }) => (
        <li key={key}>
          <Link to={to} className="hm-perk">
            <Icon className="hm-perk__icon" strokeWidth="1.5" aria-hidden="true" />
            <h3>{title.join(' ')}</h3>
            <p>{typeof text === 'function' ? text(shipping) : text}</p>
            <span className="hm-perk__more">Xem chi tiết</span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
  );
};

// Thẻ danh mục: ảnh người mặc đồ của nhóm hàng. Chưa có ảnh người (photo) thì dùng ảnh sản phẩm cũ (image).
const CategoryCard = ({ collection }) => {
  const [photo, setPhoto] = useState(collection.photo || collection.image);
  const tags = collection.highlights || collection.categories.map(category => category.name);
  const fallBack = () => { if (photo !== collection.image) setPhoto(collection.image); };
  return (
    <Link to={collectionUrl(collection.slug)} className={`hm-cat hm-cat--${collection.slug}`}>
      {photo && (
        <img className="hm-cat__photo" src={photo} alt={photo === collection.photo ? collection.photoAlt || '' : ''} loading="lazy" onError={fallBack} />
      )}
      <div className="hm-cat__body">
        <h3>{collection.title}</h3>
        <p>{collection.description}</p>
        {tags.length > 0 && (
          <ul className="hm-cat__tags">{tags.map(name => <li key={name}>{name}</li>)}</ul>
        )}
        <span className="hm-cat__cta">Khám phá ngay</span>
      </div>
    </Link>
  );
};

// Một khối sản phẩm trên trang chủ (Mới về / Bán chạy / Giảm giá).
const ProductShelf = ({ eyebrow, title, accent, link, products, loading }) => {
  if (!loading && !products.length) return null;
  return (
    <section className="fh-section fh-products">
      <div className="fh-section-heading">
        <div>
          <span className="lux-eyebrow lux-eyebrow--shelf lux-eyebrow--after">{eyebrow}</span>
          <h2>{title} <em>{accent}</em></h2>
        </div>
        <Link to={link} className="lux-view-all">Xem tất cả <ArrowRightIcon /></Link>
      </div>
      <ProductGrid products={products} loading={loading} skeletonCount={4} cols={{ xs: 6, md: 3 }} />
    </section>
  );
};

const HomePage = () => {
  const { collections } = useCatalog();
  const [shelves, setShelves] = useState({ newest: [], bestSelling: [], onSale: [] });
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [heroOk, setHeroOk] = useState(true);
  const [banners, setBanners] = useState(null); // null: đang tải, []: dùng hero tĩnh

  const fetchShelves = useCallback(signal => Promise.all([
      productApi.featured(8, signal, { sort: 'newest' }),
      productApi.featured(8, signal, { sort: 'best_selling' }),
      productApi.featured(8, signal, { onSale: true }),
    ])
      .then(([newest, bestSelling, onSale]) => setShelves({
        newest: newest.data || [], bestSelling: bestSelling.data || [], onSale: onSale.data || [],
      }))
      .catch(error => { if (error.code !== 'ERR_CANCELED') setFailed(true); })
      .finally(() => { if (!signal?.aborted) setLoading(false); }), []);

  const retry = () => {
    setLoading(true);
    setFailed(false);
    fetchShelves();
  };

  useEffect(() => {
    const abort = new AbortController();
    fetchShelves(abort.signal);
    return () => abort.abort();
  }, [fetchShelves]);

  useEffect(() => {
    const abort = new AbortController();
    bannerApi.listPublic(abort.signal)
      .then(setBanners)
      .catch(error => { if (error.code !== 'ERR_CANCELED') setBanners([]); });
    return () => abort.abort();
  }, []);

  const shopCollections = collections.filter(collection => collection.categories.length);

  return (
    <div className="fashion-home">
      <div className="home-backdrop" aria-hidden="true">
        <span className="home-backdrop__milk" />
        <span className="home-backdrop__milk" />
        <span className="home-backdrop__silk home-backdrop__silk--back" />
        <span className="home-backdrop__silk" />
      </div>
      <title>TV Studio — Fashion & Style</title>

      {!banners && <div className="hero-slider-loading" aria-hidden="true" />}
      {banners?.length > 0 && (
        <>
          <h1 className="visually-hidden">TV Studio — Thời trang & phong cách</h1>
          <HeroSlider key={banners.map(banner => banner.id).join()} banners={banners} />
        </>
      )}
      {/* Không có banner nào thì hiện hero tĩnh. */}
      {banners?.length === 0 && (
        <section className="fh-hero">
          <div className="fh-hero-content">
            <span className="fh-eyebrow">TV FASHION / COLLECTION 2026</span>
            <h1>DEFINE YOUR<span> OWN STYLE.</span></h1>
            <p>Khám phá bộ sưu tập thời trang hiện đại. Đơn giản, tinh tế và đầy cá tính.</p>
            <div className="fh-hero-actions">
              <Link to="/products" className="fh-primary-btn">Khám phá ngay <ArrowRightIcon size={18} /></Link>
            </div>
          </div>
          <div className="fh-hero-visual">
            {heroOk
              ? <img src={HERO_IMAGE} alt="Bộ sưu tập thời trang TV" onError={() => setHeroOk(false)} />
              : <div className="fh-hero-fallback">TV<span>.</span></div>}
            <div className="fh-image-label">NEW SEASON — 2026</div>
          </div>
        </section>
      )}

      {shopCollections.length > 0 && (
        <section className="hm-section hm-cats" id="categories" aria-labelledby="categories-title">
          <div className="hm-cats__head">
            <h2 id="categories-title" className="hm-title">Mua sắm theo danh mục</h2>
            <Link to="/products" className="lux-view-all">Xem tất cả <ArrowRightIcon /></Link>
          </div>
          <div className="hm-cats__grid">
            {shopCollections.map(collection => (
              <CategoryCard key={collection.slug} collection={collection} />
            ))}
          </div>
        </section>
      )}

      {failed ? (
        <div className="empty-state">
          <p>Không tải được sản phẩm. Vui lòng thử lại sau ít phút.</p>
          <Button variant="dark" onClick={retry}>Thử lại</Button>
        </div>
      ) : (
        <>
          <ProductShelf eyebrow="JUST IN" title="Hàng" accent="mới về" link="/products?sort=newest"
            products={shelves.newest} loading={loading} />
          <ProductShelf eyebrow="BEST SELLERS" title="Bán chạy" accent="nhất" link="/products?sort=best_selling"
            products={shelves.bestSelling} loading={loading} />
          <ProductShelf eyebrow="ON SALE" title="Đang" accent="giảm giá" link="/products?onSale=true"
            products={shelves.onSale} loading={loading} />
        </>
      )}

      <section className="fh-bottom-banner">
        <span>TV FASHION</span>
        <h2>STYLE IS AN ATTITUDE.</h2>
        <p>Tìm kiếm những thiết kế phù hợp với phong cách của bạn.</p>
        <Link to="/products" className="fh-primary-btn">Mua sắm ngay ↗</Link>
      </section>

      {/* Cam kết đặt cuối trang, ngay trên footer. */}
      <PerkSection />
    </div>
  );
};

export default HomePage;
