import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Table, Button, Alert, Form, Modal } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
const blank = {
  name: '',
  price: '',
  sale_price: '',
  stock: '0',
  category_id: '',
  brand: '',
  description: '',
  short_description: '',
  status: 'active',
};
const ManageProducts = () => {
  const [items, setItems] = useState([]),
    [cats, setCats] = useState([]),
    [form, setForm] = useState(blank),
    [editing, setEditing] = useState(null),
    [show, setShow] = useState(false),
    [image, setImage] = useState(null),
    [error, setError] = useState(''),
    [message, setMessage] = useState('');
  const refresh = () =>
    api
      .get('management/products')
      .then((r) => setItems(r.data.data))
      .catch((e) => setError(apiError(e)));
  useEffect(() => {
    refresh();
    api
      .get('categories/all')
      .then((r) => setCats(r.data.data))
      .catch(() => {});
  }, []);
  const open = (p) => {
    setEditing(p?.id || null);
    setForm(
      p
        ? {
            ...p,
            price: String(p.price),
            sale_price: p.sale_price ?? '',
            stock: String(p.stock),
            category_id: String(p.category_id || ''),
          }
        : blank,
    );
    setImage(null);
    setShow(true);
  };
  const save = async (e) => {
    e.preventDefault();
    setError('');
    const body = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      if (
        [
          'name',
          'price',
          'sale_price',
          'stock',
          'category_id',
          'brand',
          'description',
          'short_description',
          'status',
        ].includes(key)
      )
        body.append(key, val ?? '');
    });
    if (image) body.append('image', image);
    try {
      if (editing) await api.put(`products/${editing}`, body);
      else await api.post('products', body);
      setShow(false);
      setMessage('Đã lưu sản phẩm');
      refresh();
    } catch (e) {
      setError(apiError(e));
    }
  };
  const flip = async (p) => {
    try {
      await api.patch(`products/${p.id}/status`, { status: p.status === 'active' ? 'inactive' : 'active' });
      refresh();
    } catch (e) {
      setError(apiError(e));
    }
  };
  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between">
        <h1 className="page-title">Quản lý sản phẩm</h1>
        <Button variant="dark" onClick={() => open(null)}>
          + Thêm sản phẩm
        </Button>
      </div>
      <Link to="/management">← Dashboard</Link>
      {error && (
        <Alert variant="danger" className="mt-3">
          {error}
        </Alert>
      )}
      {message && (
        <Alert variant="success" className="mt-3">
          {message}
        </Alert>
      )}
      <div className="table-responsive mt-4">
        <Table hover>
          <thead>
            <tr>
              <th>ID</th>
              <th>Tên</th>
              <th>Danh mục</th>
              <th>Giá</th>
              <th>Tồn kho</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.name}</td>
                <td>{p.category_name}</td>
                <td>{Number(p.price).toLocaleString('vi-VN')}đ</td>
                <td>{p.available_stock ?? p.stock}</td>
                <td>{p.status}</td>
                <td>
                  <Button size="sm" variant="outline-dark" onClick={() => open(p)}>
                    Sửa
                  </Button>{' '}
                  <Link className="btn btn-sm btn-outline-primary" to={`/management/products/${p.id}/assets`}>
                    Ảnh / Size
                  </Link>{' '}
                  <Button size="sm" variant="outline-secondary" onClick={() => flip(p)}>
                    {p.status === 'active' ? 'Ẩn' : 'Hiện'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      <Modal show={show} onHide={() => setShow(false)} size="lg">
        <Form onSubmit={save}>
          <Modal.Header closeButton>
            <Modal.Title>{editing ? 'Sửa' : 'Thêm'} sản phẩm</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {error && <Alert variant="danger">{error}</Alert>}
            {[
              ['name', 'Tên sản phẩm', 'text'],
              ['price', 'Giá gốc', 'number'],
              ['sale_price', 'Giá khuyến mãi (tùy chọn)', 'number'],
              ['stock', 'Tồn kho', 'number'],
              ['brand', 'Thương hiệu', 'text'],
              ['short_description', 'Mô tả ngắn', 'text'],
              ['description', 'Mô tả chi tiết', 'text'],
            ].map(([field, label, type]) => (
              <Form.Group className="mb-2" key={field}>
                <Form.Label>{label}</Form.Label>
                <Form.Control
                  type={type}
                  required={['name', 'price', 'stock'].includes(field)}
                  min={type === 'number' ? 0 : undefined}
                  value={form[field] ?? ''}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                />
              </Form.Group>
            ))}
            <Form.Group className="mb-3">
              <Form.Label>Danh mục</Form.Label>
              <Form.Select
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              >
                <option value="">Chọn danh mục</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Label>Ảnh sản phẩm (JPG/PNG/WEBP, ≤5MB)</Form.Label>
              <Form.Control
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setImage(e.target.files[0] || null)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShow(false)}>
              Hủy
            </Button>
            <Button variant="dark" type="submit">
              Lưu sản phẩm
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default ManageProducts;
