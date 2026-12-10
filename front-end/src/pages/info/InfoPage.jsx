import { Container } from 'react-bootstrap';
import { shippingText } from '../../utils/format';
import { useSettings } from '../../context/SettingsContext';
const content = {
  about: [
    'Về TV Studio',
    'TV Studio hướng tới những sản phẩm thời trang dễ mặc, hiện đại và mang dấu ấn cá nhân.',
  ],
  contact: [
    'Liên hệ',
    'Để được hỗ trợ, hãy liên hệ trực tiếp với bộ phận chăm sóc khách hàng của TV Studio theo thông tin chính thức của cửa hàng.',
  ],
  faq: [
    'Câu hỏi thường gặp',
    'Bạn có thể theo dõi tình trạng đơn hàng trong mục Đơn hàng của tôi sau khi đăng nhập.',
  ],
  shipping: [
    'Chính sách giao hàng',
    null, // lấy theo cấu hình phí giao hàng của Admin
  ],
  returns: ['Chính sách đổi trả', 'Vui lòng liên hệ cửa hàng để được xác nhận điều kiện đổi trả.'],
  privacy: [
    'Bảo mật',
    'Chúng tôi dùng thông tin giao hàng để xử lý đơn. Không nhập thông tin thẻ trực tiếp vào website mô phỏng.',
  ],
  terms: ['Điều khoản', 'Sản phẩm và mức giá được xác nhận lại khi tạo đơn hàng trên máy chủ.'],
};
const InfoPage = ({ type }) => {
  const { settings, shipping } = useSettings();
  const [title, defaultBody] = content[type] || ['Thông tin', 'Nội dung đang cập nhật.'];
  // Nội dung Admin cấu hình được ưu tiên hơn nội dung mặc định.
  const body = { shipping: settings.shipping_note, returns: settings.return_policy }[type] || defaultBody ||
    shippingText(shipping);
  const contacts =
    type !== 'contact'
      ? []
      : [
          ['Email', settings.contact_email],
          ['Điện thoại', settings.contact_phone],
          ['Địa chỉ', settings.shop_address],
        ].filter(([, value]) => value);
  return (
    <Container className="py-4">
      <h1 className="page-title">{title}</h1>
      <p className="lead" style={{ whiteSpace: 'pre-line' }}>
        {body}
      </p>
      {contacts.map(([label, value]) => (
        <p key={label}>
          <b>{label}:</b> {value}
        </p>
      ))}
    </Container>
  );
};

export default InfoPage;
