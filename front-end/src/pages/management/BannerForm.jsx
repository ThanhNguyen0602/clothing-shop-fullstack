import { useEffect, useState } from 'react';
import { Alert, Button, Col, Form, Modal, Row } from 'react-bootstrap';
import { bannerApi } from '../../services/bannerApi';
import { apiError, imageSrc } from '../../utils/axiosClient';
import { useToast } from '../../hooks/useToast';

const TEXT_FIELDS = ['title', 'subtitle', 'badge_text', 'badge_color', 'link_url', 'button_text', 'text_position', 'text_theme'];
const blank = {
  title: '', subtitle: '', badge_text: '', badge_color: '#d4ad76', link_url: '/products', button_text: 'MUA NGAY',
  text_position: 'left', text_theme: 'light', is_active: true, starts_at: '', ends_at: '',
};

/** Giờ ISO từ API -> giá trị cho ô datetime-local (theo giờ máy người dùng). */
const toLocalInput = value => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const toIso = value => (value ? new Date(value).toISOString() : '');

const toForm = banner => (banner ? {
  ...Object.fromEntries(TEXT_FIELDS.map(field => [field, banner[field] ?? ''])),
  is_active: Boolean(banner.is_active),
  starts_at: toLocalInput(banner.starts_at),
  ends_at: toLocalInput(banner.ends_at),
} : blank);

/** Ô chọn ảnh có xem trước: ảnh mới chọn, hoặc ảnh đang lưu. */
const ImageField = ({ id, label, hint, ratio, savedUrl, file, required, onChange }) => {
  // Tạo link xem trước khi có file mới; effect chỉ thu hồi link cũ để giải phóng bộ nhớ.
  const [preview, setPreview] = useState({ file: null, url: '' });
  if (preview.file !== file) setPreview({ file, url: file ? URL.createObjectURL(file) : '' });

  useEffect(() => () => { if (preview.url) URL.revokeObjectURL(preview.url); }, [preview.url]);

  const source = preview.url || imageSrc(savedUrl);
  return (
    <Form.Group controlId={id}>
      <Form.Label>{label}</Form.Label>
      <div className="banner-preview" style={{ aspectRatio: ratio }}>
        {source ? <img src={source} alt={`Xem trước ${label.toLowerCase()}`} /> : <span>Chưa chọn ảnh</span>}
      </div>
      <Form.Control type="file" accept="image/jpeg,image/png,image/webp" required={required}
        onChange={event => onChange(event.target.files[0] || null)} />
      <Form.Text>{hint}</Form.Text>
    </Form.Group>
  );
};

const BannerForm = ({ banner, onClose, onSaved }) => {
  const toast = useToast();
  const [form, setForm] = useState(() => toForm(banner));
  const [files, setFiles] = useState({ image_desktop: null, image_mobile: null });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const bind = field => ({
    value: form[field],
    onChange: event => setForm(current => ({ ...current, [field]: event.target.value })),
  });

  const save = async event => {
    event.preventDefault();
    const body = new FormData();
    TEXT_FIELDS.forEach(field => body.append(field, form[field]));
    body.append('is_active', form.is_active ? '1' : '0');
    body.append('starts_at', toIso(form.starts_at));
    body.append('ends_at', toIso(form.ends_at));
    Object.entries(files).forEach(([field, file]) => { if (file) body.append(field, file); });

    setSaving(true);
    setError('');
    try {
      const response = banner ? await bannerApi.update(banner.id, body) : await bannerApi.create(body);
      toast.success(response.data.message);
      onSaved();
    } catch (err) {
      setError(apiError(err));
      setSaving(false);
    }
  };

  return (
    <Modal show onHide={onClose} size="lg" backdrop="static">
      <Form onSubmit={save}>
        <Modal.Header closeButton>
          <Modal.Title>{banner ? 'Sửa banner' : 'Thêm banner'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Row className="g-3">
            <Col md={8}>
              <ImageField id="banner-desktop" label="Ảnh desktop" hint="Tỉ lệ 16:7, nên từ 1600×700. JPG/PNG/WEBP, tối đa 5 MB."
                ratio="16 / 7" savedUrl={banner?.image_desktop} file={files.image_desktop} required={!banner}
                onChange={file => setFiles(current => ({ ...current, image_desktop: file }))} />
            </Col>
            <Col md={4}>
              <ImageField id="banner-mobile" label="Ảnh mobile" hint="Tỉ lệ 4:5, nên từ 800×1000. Bỏ trống thì dùng ảnh desktop."
                ratio="4 / 5" savedUrl={banner?.image_mobile} file={files.image_mobile}
                onChange={file => setFiles(current => ({ ...current, image_mobile: file }))} />
            </Col>

            <Form.Group as={Col} xs={12} controlId="banner-title">
              <Form.Label>Tiêu đề</Form.Label>
              <Form.Control required maxLength={120} {...bind('title')} />
            </Form.Group>
            <Form.Group as={Col} xs={12} controlId="banner-subtitle">
              <Form.Label>Dòng phụ (tùy chọn)</Form.Label>
              <Form.Control maxLength={200} {...bind('subtitle')} />
            </Form.Group>
            <Form.Group as={Col} xs={8} md={5} controlId="banner-badge">
              <Form.Label>Nhãn (tùy chọn)</Form.Label>
              <Form.Control maxLength={40} placeholder="VD: MINI COLLECTION" {...bind('badge_text')} />
            </Form.Group>
            <Form.Group as={Col} xs={4} md={2} controlId="banner-badge-color">
              <Form.Label>Màu nhãn</Form.Label>
              <Form.Control type="color" {...bind('badge_color')} />
            </Form.Group>
            <Form.Group as={Col} md={5} controlId="banner-button">
              <Form.Label>Chữ trên nút</Form.Label>
              <Form.Control maxLength={30} placeholder="MUA NGAY" {...bind('button_text')} />
            </Form.Group>
            <Form.Group as={Col} xs={12} controlId="banner-link">
              <Form.Label>Link khi bấm nút</Form.Label>
              <Form.Control required maxLength={500} {...bind('link_url')} />
              <Form.Text>Link trong web bắt đầu bằng &quot;/&quot; (VD: /products?onSale=true) hoặc link https://</Form.Text>
            </Form.Group>
            <Form.Group as={Col} xs={6} controlId="banner-position">
              <Form.Label>Vị trí chữ</Form.Label>
              <Form.Select {...bind('text_position')}>
                <option value="left">Trái</option>
                <option value="center">Giữa</option>
                <option value="right">Phải</option>
              </Form.Select>
            </Form.Group>
            <Form.Group as={Col} xs={6} controlId="banner-theme">
              <Form.Label>Màu chữ</Form.Label>
              <Form.Select {...bind('text_theme')}>
                <option value="light">Sáng (cho ảnh tối)</option>
                <option value="dark">Tối (cho ảnh sáng)</option>
              </Form.Select>
            </Form.Group>
            <Form.Group as={Col} md={6} controlId="banner-start">
              <Form.Label>Hiện từ (tùy chọn)</Form.Label>
              <Form.Control type="datetime-local" {...bind('starts_at')} />
            </Form.Group>
            <Form.Group as={Col} md={6} controlId="banner-end">
              <Form.Label>Hiện đến (tùy chọn)</Form.Label>
              <Form.Control type="datetime-local" min={form.starts_at || undefined} {...bind('ends_at')} />
            </Form.Group>
            <Col xs={12}>
              <Form.Check type="switch" id="banner-active" label="Hiện banner trên trang chủ" checked={form.is_active}
                onChange={event => setForm({ ...form, is_active: event.target.checked })} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={saving} onClick={onClose}>Hủy</Button>
          <Button variant="dark" type="submit" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu banner'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default BannerForm;
