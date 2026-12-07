import { Link } from 'react-router-dom';
import { imageSrc } from '../../utils/axiosClient';

/** Chọn chữ đen hay trắng để luôn đọc được trên màu nhãn. */
const readableOn = hex => {
  const [r, g, b] = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#171411' : '#fff';
};

/** Link nội bộ dùng router; link https mở tab mới. */
const BannerLink = ({ to, children }) => (to.startsWith('/')
  ? <Link to={to} className="banner-slide__button">{children}</Link>
  : <a href={to} target="_blank" rel="noopener noreferrer" className="banner-slide__button">{children}</a>);

/**
 * Một slide: ảnh nền + nhãn + tiêu đề + dòng phụ + nút.
 * Slide không hiển thị được đặt inert để không Tab hay đọc màn hình vào được.
 */
const BannerSlide = ({ banner, clone, current, eager, label }) => {
  const badgeColor = banner.badge_color || '#d4ad76';
  return (
    <div className={`banner-slide banner-slide--${banner.text_position} banner-slide--${banner.text_theme}`}
      role="group" aria-roledescription="slide" aria-label={label} aria-hidden={clone || undefined} inert={!current || clone}>
      <picture>
        {banner.image_mobile && <source media="(max-width: 767.98px)" srcSet={imageSrc(banner.image_mobile)} />}
        <img src={imageSrc(banner.image_desktop)} alt="" draggable="false"
          loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} />
      </picture>
      <div className="banner-slide__content">
        {banner.badge_text && (
          <span className="banner-slide__badge" style={{ background: badgeColor, color: readableOn(badgeColor) }}>
            {banner.badge_text}
          </span>
        )}
        <h2>{banner.title}</h2>
        {banner.subtitle && <p>{banner.subtitle}</p>}
        <BannerLink to={banner.link_url}>{banner.button_text} <span aria-hidden="true">→</span></BannerLink>
      </div>
    </div>
  );
};

export default BannerSlide;
