import { useEffect, useState } from 'react';
import { Container, Table, Form, Button, Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import api, { apiError } from '../../utils/axiosClient';
const ManageCategories = () => {
  const [items, setItems] = useState([]),
    [name, setName] = useState(''),
    [description, setDescription] = useState(''),
    [error, setError] = useState('');
  const refresh = () =>
    api
      .get('categories/all')
      .then((r) => setItems(r.data.data))
      .catch((e) => setError(apiError(e)));
  useEffect(() => {
    refresh();
  }, []);
  const add = async (e) => {
    e.preventDefault();
    try {
      await api.post('categories', { name, description });
      setName('');
      setDescription('');
      refresh();
    } catch (e) {
      setError(apiError(e));
    }
  };
  const edit = async (c) => {
    const name = window.prompt('Đổi tên danh mục', c.name);
    if (name === null || !name.trim()) return;
    try {
      await api.put(`categories/${c.id}`, { name, description: c.description, status: c.status });
      refresh();
    } catch (e) {
      setError(apiError(e));
    }
  };
  const toggle = async (c) => {
    try {
      await api.put(`categories/${c.id}`, {
        name: c.name,
        description: c.description,
        status: c.status === 'active' ? 'inactive' : 'active',
      });
      refresh();
    } catch (e) {
      setError(apiError(e));
    }
  };
  return (
    <Container className="py-4">
      <h1 className="page-title">Danh mục</h1>
      <Link to="/management">← Dashboard</Link>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={add} className="d-flex flex-wrap gap-2 my-4">
        <Form.Control
          style={{ maxWidth: 260 }}
          placeholder="Tên danh mục"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Form.Control
          style={{ maxWidth: 340 }}
          placeholder="Mô tả"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <Button type="submit" variant="dark">
          Thêm danh mục
        </Button>
      </Form>
      <Table>
        <thead>
          <tr>
            <th>Mã</th>
            <th>Tên</th>
            <th>Mô tả</th>
            <th>Trạng thái</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id}>
              <td>{c.id}</td>
              <td>{c.name}</td>
              <td>{c.description}</td>
              <td>{c.status}</td>
              <td>
                <Button size="sm" className="me-2" variant="outline-primary" onClick={() => edit(c)}>
                  Sửa tên
                </Button>
                <Button size="sm" variant="outline-dark" onClick={() => toggle(c)}>
                  {c.status === 'active' ? 'Ẩn' : 'Hiện'}
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Container>
  );
};

export default ManageCategories;
