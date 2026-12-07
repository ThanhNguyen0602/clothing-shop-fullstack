import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Table, Form, Button, Alert, Card, Row, Col } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useToast } from '../../context/ToastContext';
import { money, dateTime } from '../../utils/format';

// Ô datetime-local cần dạng "YYYY-MM-DDTHH:mm" theo giờ máy.
const localInput = value => {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const EMPTY = () => ({
  code: '', description: '', discount_type: 'percent', discount_value: '', max_discount: '',
  min_order_amount: '0', usage_limit: '', usage_per_user: '1',
  start_date: localInput(Date.now()), end_date: localInput(Date.now() + 30 * 864e5), status: 'active',
});

const ManageCoupons = () => {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => api.get('management/coupons')
    .then(response => { setItems(response.data.data || []); setError(''); })
    .catch(err => setError(apiError(err))), []);

  useEffect(() => { refresh(); }, [refresh]);

  const set = key => event => setForm(current => ({ ...current, [key]: event.target.value }));

  const edit = coupon => {
    setEditing(coupon.id);
    setForm({
      code: coupon.code, description: coupon.description || '', discount_type: coupon.discount_type,
      discount_value: String(Number(coupon.discount_value)), max_discount: coupon.max_discount ? String(Number(coupon.max_discount)) : '',
      min_order_amount: String(Number(coupon.min_order_amount)), usage_limit: coupon.usage_limit ?? '',
      usage_per_user: String(coupon.usage_per_user), start_date: localInput(coupon.start_date),
      end_date: localInput(coupon.end_date), status: coupon.status,
    });
  };

  const reset = () => { setEditing(null); setForm(EMPTY()); };

  const save = async event => {
    event.preventDefault();
    setBusy(true);
    const body = {
      ...form,
      start_date: new Date(form.start_date).toISOString(),
      end_date: new Date(form.end_date).toISOString(),
      max_discount: form.discount_type === 'percent' ? form.max_discount : '',
    };
    try {
      const response = editing ? await api.put(`management/coupons/${editing}`, body) : await api.post('management/coupons', body);
      toast.success(response.data.message);
      reset();
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async coupon => {
    if (!window.confirm(`Xoá mã ${coupon.code}? Mã đã có đơn dùng sẽ chỉ bị ngừng áp dụng.`)) return;
    try {
      const response = await api.delete(`management/coupons/${coupon.id}`);
      toast.success(response.data.message);
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const value = coupon => (coupon.discount_type === 'percent'
    ? `${Number(coupon.discount_value)}%${coupon.max_discount ? ` (tối đa ${money(coupon.max_discount)})` : ''}`
    : money(coupon.discount_value));

  return (
    <Container className="py-4">
      <title>Mã giảm giá | TV Studio</title>
      <Link to="/management" className="back-link">← Dashboard</Link>
      <h1 className="page-title mt-2">Mã giảm giá</h1>
      {error && <Alert variant="danger">{error}</Alert>}

      <Card className="p-4 my-4">
        <h4>{editing ? `Sửa mã #${editing}` : 'Tạo mã mới'}</h4>
        <Form onSubmit={save}>
          <Row className="g-3">
            <Col md={3}><Form.Label>Mã</Form.Label><Form.Control required pattern="[A-Za-z0-9_\-]{3,50}" value={form.code} onChange={event => setForm({ ...form, code: event.target.value.toUpperCase() })} /></Col>
            <Col md={5}><Form.Label>Mô tả</Form.Label><Form.Control maxLength={500} value={form.description} onChange={set('description')} /></Col>
            <Col md={2}><Form.Label>Loại</Form.Label>
              <Form.Select value={form.discount_type} onChange={set('discount_type')}><option value="percent">Theo %</option><option value="fixed">Số tiền</option></Form.Select></Col>
            <Col md={2}><Form.Label>Giá trị {form.discount_type === 'percent' ? '(%)' : '(đ)'}</Form.Label><Form.Control required type="number" min="1" max={form.discount_type === 'percent' ? 100 : undefined} value={form.discount_value} onChange={set('discount_value')} /></Col>
            {form.discount_type === 'percent' && <Col md={3}><Form.Label>Giảm tối đa (đ)</Form.Label><Form.Control type="number" min="0" value={form.max_discount} onChange={set('max_discount')} /></Col>}
            <Col md={3}><Form.Label>Đơn tối thiểu (đ)</Form.Label><Form.Control type="number" min="0" value={form.min_order_amount} onChange={set('min_order_amount')} /></Col>
            <Col md={3}><Form.Label>Tổng lượt dùng</Form.Label><Form.Control type="number" min="1" placeholder="Không giới hạn" value={form.usage_limit} onChange={set('usage_limit')} /></Col>
            <Col md={3}><Form.Label>Lượt mỗi khách</Form.Label><Form.Control required type="number" min="1" value={form.usage_per_user} onChange={set('usage_per_user')} /></Col>
            <Col md={4}><Form.Label>Bắt đầu</Form.Label><Form.Control required type="datetime-local" value={form.start_date} onChange={set('start_date')} /></Col>
            <Col md={4}><Form.Label>Kết thúc</Form.Label><Form.Control required type="datetime-local" value={form.end_date} onChange={set('end_date')} /></Col>
            <Col md={4}><Form.Label>Trạng thái</Form.Label>
              <Form.Select value={form.status} onChange={set('status')}><option value="active">Đang áp dụng</option><option value="inactive">Ngừng</option></Form.Select></Col>
          </Row>
          <div className="d-flex gap-2 mt-3">
            <Button type="submit" variant="dark" disabled={busy}>{editing ? 'Lưu thay đổi' : 'Tạo mã'}</Button>
            {editing && <Button variant="outline-secondary" onClick={reset}>Huỷ sửa</Button>}
          </div>
        </Form>
      </Card>

      <div className="table-responsive">
        <Table hover className="align-middle">
          <thead><tr><th>Mã</th><th>Giảm</th><th>Đơn tối thiểu</th><th>Đã dùng</th><th>Hiệu lực</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody>
            {items.map(coupon => (
              <tr key={coupon.id}>
                <td><strong>{coupon.code}</strong><div className="small text-muted">{coupon.description}</div></td>
                <td>{value(coupon)}</td>
                <td>{money(coupon.min_order_amount)}</td>
                <td>{coupon.used_count}{coupon.usage_limit ? ` / ${coupon.usage_limit}` : ''}</td>
                <td className="small">{dateTime(coupon.start_date)}<br />→ {dateTime(coupon.end_date)}</td>
                <td>{coupon.status === 'active' ? 'Đang áp dụng' : 'Ngừng'}</td>
                <td className="text-nowrap">
                  <Button size="sm" variant="outline-dark" className="me-1" onClick={() => edit(coupon)}>Sửa</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => remove(coupon)}>Xoá</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
        {!items.length && <p className="text-muted text-center py-4">Chưa có mã giảm giá.</p>}
      </div>
    </Container>
  );
};

export default ManageCoupons;
