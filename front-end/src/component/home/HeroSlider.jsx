import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import BannerSlide from './BannerSlide';
import './HeroSlider.css';

const SLIDE_MS = 600;      // thời gian trượt
const AUTOPLAY_MS = 5000;  // thời gian mỗi slide
const SWIPE_MIN = 50;      // vuốt ít nhất 50px mới chuyển slide

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** Theo dõi cài đặt "giảm chuyển động" của hệ điều hành. */
const useReducedMotion = () => {
  const [reduced, setReduced] = useState(() => window.matchMedia(REDUCED_QUERY).matches);
  useEffect(() => {
    const media = window.matchMedia(REDUCED_QUERY);
    const onChange = () => setReduced(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return reduced;
};

/**
 * Banner trình chiếu tự viết (không dùng thư viện).
 *
 * Lặp vô hạn bằng slide bản sao ở hai đầu:  [bản sao cuối] 1 2 3 [bản sao đầu]
 * - position là vị trí trên dải này (slide thật bắt đầu từ 1).
 * - Trượt tới bản sao xong thì "nhảy" không hiệu ứng về slide thật tương ứng, mắt thường không thấy.
 */
const HeroSlider = ({ banners }) => {
  const count = banners.length;
  const multiple = count > 1;
  const reduced = useReducedMotion();

  const [position, setPosition] = useState(multiple ? 1 : 0);
  const [animated, setAnimated] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);

  const trackRef = useRef(null);
  const moving = useRef(false);   // đang trượt: bỏ qua thao tác mới
  const timer = useRef(null);
  const drag = useRef(null);      // { startX, startY, dx, active }
  const dragged = useRef(false);  // vừa vuốt xong: không tính là bấm link

  const active = multiple ? (position - 1 + count) % count : 0;
  const paused = hovered || focused || hidden;

  // ---------- Chuyển slide ----------

  const goTo = useCallback(target => {
    if (moving.current) return;
    moving.current = true;
    setAnimated(!reduced);
    setPosition(target);
    timer.current = setTimeout(() => {
      moving.current = false;
      setAnimated(false);
      // Đang ở bản sao thì về slide thật.
      if (target === 0) setPosition(count);
      else if (target === count + 1) setPosition(1);
    }, reduced ? 0 : SLIDE_MS);
  }, [count, reduced]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const next = () => goTo(position + 1);
  const previous = () => goTo(position - 1);

  // Buộc trình duyệt vẽ vị trí vừa "nhảy" trước khi bật lại hiệu ứng trượt.
  useLayoutEffect(() => {
    if (!animated) trackRef.current?.getBoundingClientRect();
  }, [animated, position]);

  // ---------- Tạm dừng khi tab bị ẩn ----------

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // ---------- Bàn phím và vuốt ----------

  const onKeyDown = event => {
    if (!multiple) return;
    if (event.key === 'ArrowRight') next();
    else if (event.key === 'ArrowLeft') previous();
    else return;
    event.preventDefault();
  };

  const setDragOffset = dx => trackRef.current?.style.setProperty('--drag', `${dx}px`);

  const onPointerDown = event => {
    dragged.current = false;
    if (!multiple || event.pointerType === 'mouse' || moving.current) return;
    drag.current = { startX: event.clientX, startY: event.clientY, dx: 0, active: false };
  };

  const onPointerMove = event => {
    const state = drag.current;
    if (!state) return;
    state.dx = event.clientX - state.startX;
    if (!state.active) {
      // Chỉ bắt đầu vuốt khi kéo ngang rõ ràng; kéo dọc để trình duyệt cuộn trang.
      if (Math.abs(state.dx) < 8 || Math.abs(state.dx) < Math.abs(event.clientY - state.startY)) return;
      state.active = true;
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setDragOffset(state.dx);
  };

  const onPointerEnd = event => {
    const state = drag.current;
    if (!state) return;
    drag.current = null;
    if (!state.active) return;
    setDragOffset(0);
    if (event.type === 'pointercancel' || Math.abs(state.dx) < SWIPE_MIN) return;
    if (state.dx < 0) next();
    else previous();
  };

  // Vuốt xong trình duyệt có thể bắn thêm click: chặn để không mở link nhầm.
  const onClickCapture = event => {
    if (!dragged.current) return;
    dragged.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  // ---------- Hiển thị ----------

  const slides = multiple
    ? [
      { banner: banners[count - 1], index: count - 1, clone: true },
      ...banners.map((banner, index) => ({ banner, index, clone: false })),
      { banner: banners[0], index: 0, clone: true },
    ]
    : banners.map((banner, index) => ({ banner, index, clone: false }));

  return (
    <section
      className={`hero-slider ${paused ? 'is-paused' : ''}`}
      aria-roledescription="carousel"
      aria-label="Banner khuyến mãi"
      tabIndex={multiple ? 0 : undefined}
      onKeyDown={onKeyDown}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false); }}
      onFocus={event => { if (event.target.matches(':focus-visible')) setFocused(true); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    >
      <div className="hero-slider__viewport"
        onPointerDown={onPointerDown} onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onClickCapture={onClickCapture}>
        <div ref={trackRef} className={`hero-slider__track ${animated ? 'is-animated' : ''}`}
          aria-live={paused ? 'polite' : 'off'}
          style={{ '--position': position, '--slide-ms': `${SLIDE_MS}ms` }}>
          {slides.map(({ banner, index, clone }, slot) => (
            <BannerSlide key={clone ? `clone-${slot}` : banner.id} banner={banner} clone={clone}
              current={slot === position} eager={slot === (multiple ? 1 : 0)}
              label={`Slide ${index + 1} / ${count}`} />
          ))}
        </div>
      </div>

      {multiple && (
        <div className="hero-slider__controls">
          <div className="hero-slider__dots">
            {banners.map((banner, index) => (
              <button key={banner.id} type="button" aria-label={`Chuyển tới slide ${index + 1}`}
                aria-current={index === active ? 'true' : undefined}
                className={`hero-slider__dot ${index === active ? 'is-active' : ''}`}
                onClick={() => { if (index !== active) goTo(index + 1); }}>
                {/* Thanh tiến trình cũng là đồng hồ tự chạy: lấp đầy xong thì sang slide kế.
                    Tạm dừng chỉ cần dừng animation, chạy tiếp đúng chỗ đang dở. */}
                <span>
                  {index === active && (
                    <i className={reduced ? 'is-full' : ''} style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                      onAnimationEnd={next} />
                  )}
                </span>
              </button>
            ))}
          </div>
          <button type="button" className="hero-slider__arrow" aria-label="Slide trước" onClick={previous}>‹</button>
          <button type="button" className="hero-slider__arrow" aria-label="Slide sau" onClick={next}>›</button>
        </div>
      )}
    </section>
  );
};

export default HeroSlider;
