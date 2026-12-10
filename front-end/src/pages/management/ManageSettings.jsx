import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Form, Button, Alert, Card } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useSettings } from '../../context/SettingsContext';

const fields = {
  shop_name: 'Tên cửa hàng', contact_email: 'Email liên hệ', contact_phone: 'Số điện thoại',
  shop_address: 'Địa chỉ', shipping_note: 'Chính sách giao hàng', return_policy: 'Chính sách đổi trả',
};

const ManageSettings = () => {
  const { reload } = useSettings();
  const [data, setData] = useState({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get('admin/settings').then(r => setData(r.data.data)).catch(e => setMessage(apiError(e)));
  }, []);

  const save = async e => {
    e.preventDefault();
    try {
      const body = Object.fromEntries(Object.entries(data).map(([key, value]) => [key, String(value ?? '')]));
      await api.put('admin/settings', body);
      await reload();
      setMessage('Đã lưu cài đặt');
    } catch (err) {
      setMessage(apiError(err));
    }
  };

  return (
    <Container className="py-4">
      <Link to="/management">← Dashboard</Link>
      <h1 className="page-title">Cấu hình cửa hàng</h1>
      {message && <Alert variant="info">{message}</Alert>}
      <Card className="p-4">
        <Form onSubmit={save}>
          {Object.entries(fields).map(([key, label]) => (
            <Form.Group className="mb-3" key={key}>
              <Form.Label>{label}</Form.Label>
              <Form.Control value={data[key] || ''} onChange={e => setData({ ...data, [key]: e.target.value })} />
            </Form.Group>
          ))}
          <h4 className="mt-4">Phí giao hàng</h4>
          <div className="row g-3 mb-3">
            <Form.Group className="col-md-6" controlId="shipping-fee">
              <Form.Label>Phí giao hàng mỗi đơn (đ)</Form.Label>
              <Form.Control type="number" min={0} max={100000000} step={1000} required value={data.shipping_fee ?? ''}
                onChange={e => setData({ ...data, shipping_fee: e.target.value })} />
            </Form.Group>
            <Form.Group className="col-md-6" controlId="free-threshold">
              <Form.Label>Miễn phí giao hàng cho đơn từ (đ, 0 = không áp dụng)</Form.Label>
              <Form.Control type="number" min={0} max={100000000} step={1000} required value={data.free_shipping_threshold ?? ''}
                onChange={e => setData({ ...data, free_shipping_threshold: e.target.value })} />
            </Form.Group>
          </div>
          <p className="small text-muted">Server dùng hai giá trị này để tính phí khi tạo đơn. Nhớ sửa "Chính sách giao hàng" ở trên cho khớp.</p>

          <h4 className="mt-4">Phương thức thanh toán</h4>
          <Form.Check type="switch" id="pay-cod" className="mb-2" label="Thanh toán khi nhận hàng (COD)"
            checked={data.payment_cod_enabled === 'true'}
            onChange={e => setData({ ...data, payment_cod_enabled: e.target.checked ? 'true' : 'false' })} />
          <Form.Check type="switch" id="pay-online" className="mb-3" label="Thanh toán online (mô phỏng)"
            checked={data.payment_online_enabled === 'true'}
            onChange={e => setData({ ...data, payment_online_enabled: e.target.checked ? 'true' : 'false' })} />

          <h4 className="mt-4">Chế độ bảo trì</h4>
          <Form.Check type="switch" id="maintenance-mode" className="mb-2"
            label="Bật bảo trì: khách vẫn xem sản phẩm nhưng không đăng ký, sửa giỏ hay đặt hàng được"
            checked={data.maintenance_mode === 'true'}
            onChange={e => setData({ ...data, maintenance_mode: e.target.checked ? 'true' : 'false' })} />
          <Form.Group className="mb-3">
            <Form.Label>Thông báo hiển thị khi bảo trì</Form.Label>
            <Form.Control value={data.maintenance_message || ''} onChange={e => setData({ ...data, maintenance_message: e.target.value })} />
          </Form.Group>
          <Button type="submit" variant="dark">Lưu cấu hình</Button>
        </Form>
      </Card>
    </Container>
  );
};

export default ManageSettings;
