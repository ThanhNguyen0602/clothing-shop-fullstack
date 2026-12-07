// Icon SVG nội bộ (không phụ thuộc thư viện ngoài), hiển thị đồng nhất trên mọi hệ điều hành.
const Svg = ({ children, size = 20, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
    {children}
  </svg>
);

export const SearchIcon = props => (
  <Svg {...props}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Svg>
);
export const CartIcon = props => (
  <Svg {...props}>
    <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" />
    <circle cx="10" cy="20" r="1.2" /><circle cx="17" cy="20" r="1.2" />
  </Svg>
);
export const UserIcon = props => (
  <Svg {...props}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Svg>
);
export const ChevronDown = props => (
  <Svg size={14} {...props}><path d="m6 9 6 6 6-6" /></Svg>
);
export const FilterIcon = props => (
  <Svg {...props}><path d="M4 6h16M7 12h10M10 18h4" /></Svg>
);
export const CheckIcon = props => (
  <Svg {...props}><path d="m5 12 5 5L20 7" /></Svg>
);
export const ArrowRightIcon = props => (
  <Svg size={16} strokeWidth="2.2" {...props}><path d="M4 12h16M14 6l6 6-6 6" /></Svg>
);
export const ChevronLeftIcon = props => (
  <Svg {...props}><path d="m15 6-6 6 6 6" /></Svg>
);
export const ChevronRightIcon = props => (
  <Svg {...props}><path d="m9 6 6 6-6 6" /></Svg>
);
export const ExpandIcon = props => (
  <Svg {...props}><path d="M3 8V3h5M3 3l6 6M16 3h5v5M21 3l-6 6M21 16v5h-5M21 21l-6-6M8 21H3v-5M3 21l6-6" /></Svg>
);
export const ArrowUpRightIcon = props => (
  <Svg {...props}><path d="M5 19 19 5M9 5h10v10" /></Svg>
);
export const BagIcon = props => (
  <Svg {...props}><path d="M5 8h14l1 13H4L5 8ZM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8M9 14a3 3 0 0 0 6 0" /></Svg>
);
export const ShieldCheckIcon = props => (
  <Svg {...props}><path d="M12 3 5 5.5V11c0 4.6 2.9 8 7 10 4.1-2 7-5.400 7-10V5.500L12 3Z" /><path d="m9 11.800 2.200 2.200L15.200 10" /></Svg>
);
export const ResizeIcon = props => (
  <Svg {...props}><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 16l8-8M12.500 8H16v3.500M8 12.500V16h3.500" /></Svg>
);
export const TruckIcon = props => (
  <Svg {...props}>
    <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" />
  </Svg>
);

// Icon loại sản phẩm (tô đặc) cho nhãn danh mục.
const SolidSvg = ({ children, ...props }) => (
  <Svg fill="currentColor" strokeWidth="1" {...props}>{children}</Svg>
);
export const TeeIcon = props => (
  <SolidSvg {...props}><path d="M8.500 4 3 7l2 5 2.500-1V20h9v-9l2.500 1 2-5-5.500-3c-.8 2.200-6.200 2.200-7 0Z" /></SolidSvg>
);
export const HangerIcon = props => (
  <Svg {...props}><path d="M9.500 6.500a2.500 2.500 0 1 1 3.500 2.300c-.7.300-1 .8-1 1.500L21 16.500c1.300.9.700 2.500-.8 2.500H3.800c-1.500 0-2.100-1.600-.8-2.500l9-6.200" /></Svg>
);
export const JacketIcon = props => (
  <SolidSvg {...props}><path d="M9 3 5.500 5 3 18l3 1 1-5v7h4.300V7L9 3ZM15 3l3.500 2L21 18l-3 1-1-5v7h-4.300V7L15 3Z" /></SolidSvg>
);
export const PantsIcon = props => (
  <SolidSvg {...props}><path d="M7.500 3h9l1.500 18h-4.200L12 9l-1.800 12H6L7.500 3Z" /></SolidSvg>
);
export const ShortsIcon = props => (
  <SolidSvg {...props}><path d="M5.500 6h13L21 17h-7l-2-6-2 6H3L5.500 6Z" /></SolidSvg>
);
export const CapIcon = props => (
  <SolidSvg {...props}><path d="M6 15c0-5 3-9 7.500-9S21 10 21 15c-4 1.500-11 1.500-15 0ZM6 16c3 1.200 6.500 1.500 9 1.200C12.500 19.500 6 20 2.500 18.500 1.800 17.500 4 16 6 16Z" /></SolidSvg>
);
export const HandbagIcon = props => (
  <Svg {...props}><path fill="currentColor" d="M4.500 9h15l1.500 12H3L4.500 9Z" /><path d="M8.500 9V7a3.500 3.500 0 0 1 7 0v2" /></Svg>
);
export const GlassesIcon = props => (
  <Svg {...props}><circle cx="6.500" cy="13.500" r="3.800" /><circle cx="17.500" cy="13.500" r="3.800" /><path d="M10.300 13c1-1 2.400-1 3.400 0M2.700 12 2 9.500M21.300 12l.7-2.500" /></Svg>
);
