import { useCallback, useEffect, useState } from 'react';
import { Container, Table, Form, Button, Alert, Card, Row, Col, Modal, Spinner } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import api, { apiError } from '../../utils/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dateTime, money } from '../../utils/format';

const ROLES = { customer: 'Khách hàng', manager: 'Quản lý', admin: 'Quản trị viên' };
const STATUSES = { active: 'Hoạt động', locked: 'Đã khóa', disabled: 'Vô hiệu' };
const emptyManager = { full_name: '', email: '', phone: '', password: '' };

// Buổi 15: chi tiết một tài khoản (GET /admin/users/:id).
const UserDetail = ({ id, onClose }) => {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`admin/users/${id}`)
      .then((response) => setUser(response.data.data))
      .catch((err) => setError(apiError(err)));
  }, [id]);

  return (
    <Modal show onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Tài khoản #{id}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        {!user && !error && <Spinner animation="border" size="sm" />}
        {user && (
          <dl className="row mb-0">
            <dt className="col-5">Họ tên</dt>
            <dd className="col-7">{user.full_name}</dd>
            <dt className="col-5">Email</dt>
            <dd className="col-7 text-break">{user.email}</dd>
            <dt className="col-5">Điện thoại</dt>
            <dd className="col-7">{user.phone || '—'}</dd>
            <dt className="col-5">Vai trò</dt>
            <dd className="col-7">{ROLES[user.role] || user.role}</dd>
            <dt className="col-5">Trạng thái</dt>
            <dd className="col-7">{STATUSES[user.status] || user.status}</dd>
            <dt className="col-5">Ngày tạo</dt>
            <dd className="col-7">{dateTime(user.created_at)}</dd>
            <dt className="col-5">Số đơn hàng</dt>
            <dd className="col-7">{user.order_count}</dd>
            <dt className="col-5">Đã thanh toán</dt>
            <dd className="col-7">{money(user.paid_total)}</dd>
            <dt className="col-5">Đơn gần nhất</dt>
            <dd className="col-7">{user.last_order_at ? dateTime(user.last_order_at) : '—'}</dd>
            <dt className="col-5">Số đánh giá</dt>
            <dd className="col-7">{user.review_count}</dd>
          </dl>
        )}
      </Modal.Body>
    </Modal>
  );
};

const ManageUsers = () => {
  const { user: me } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(params.get('search') || '');
  const [manager, setManager] = useState(emptyManager);
  const [detailId, setDetailId] = useState(null);
  const role = params.get('role') || '';
  const status = params.get('status') || '';
  const query = params.get('search') || '';

  // Bộ lọc nằm trên URL để F5 không mất; server lọc theo email/tên, vai trò, trạng thái.
  const refresh = useCallback(
    () =>
      api
        .get('admin/users', { params: { search: query || undefined, role: role || undefined, status: status || undefined } })
        .then((response) => {
          setItems(response.data.data);
          setError('');
        })
        .catch((err) => setError(apiError(err))),
    [query, role, status]
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const run = async (action, message) => {
    try {
      await action();
      toast.success(message);
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const changeRole = (user, value) => {
    if (!window.confirm(`Đổi vai trò của ${user.email} thành "${ROLES[value]}"?`)) return;
    run(() => api.patch(`admin/users/${user.id}/role`, { role: value }), 'Đã đổi vai trò');
  };

  const toggle = (user) =>
    run(
      () => api.patch(`admin/users/${user.id}/status`, { is_active: !user.is_active }),
      user.is_active ? 'Đã khóa tài khoản' : 'Đã mở khóa tài khoản'
    );

  const resetPassword = (user) => {
    const password = window.prompt(`Mật khẩu mới cho ${user.email} (tối thiểu 8 ký tự):`);
    if (password === null) return;
    run(() => api.patch(`admin/users/${user.id}/password`, { password }), 'Đã đặt lại mật khẩu');
  };

  const create = async (event) => {
    event.preventDefault();
    try {
      await api.post('admin/managers', manager);
      toast.success('Đã tạo tài khoản Manager');
      setManager(emptyManager);
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const managerFields = [
    ['full_name', 'Họ tên', 'text'],
    ['email', 'Email', 'email'],
    ['phone', 'Số điện thoại', 'tel'],
    ['password', 'Mật khẩu (≥ 8 ký tự)', 'password'],
  ];

  return (
    <Container className="py-4">
      <title>Quản trị tài khoản | TV Studio</title>
      <h1 className="page-title">Quản trị tài khoản</h1>
      <Link to="/management">← Dashboard</Link>
      {error && <Alert variant="danger" className="mt-3">{error}</Alert>}

      <Card className="p-4 my-4">
        <h4>Tạo tài khoản Manager</h4>
        <Form onSubmit={create}>
          <Row className="g-2">
            {managerFields.map(([key, label, type]) => (
              <Col key={key} md={6} lg={3}>
                <Form.Control required type={type} placeholder={label} aria-label={label} value={manager[key]}
                  minLength={key === 'password' ? 8 : undefined}
                  onChange={(event) => setManager({ ...manager, [key]: event.target.value })} />
              </Col>
            ))}
          </Row>
          <Button className="mt-3" variant="dark" type="submit">Tạo Manager</Button>
        </Form>
      </Card>

      <Form
        className="d-flex gap-2 flex-wrap mb-3"
        onSubmit={(event) => {
          event.preventDefault();
          setFilter('search', search.trim());
        }}
      >
        <Form.Control style={{ maxWidth: 280 }} placeholder="Tìm theo email hoặc tên" aria-label="Tìm kiếm"
          value={search} onChange={(event) => setSearch(event.target.value)} />
        <Button type="submit" variant="outline-dark">Tìm</Button>
        <Form.Select style={{ maxWidth: 180 }} aria-label="Lọc vai trò" value={role}
          onChange={(event) => setFilter('role', event.target.value)}>
          <option value="">Mọi vai trò</option>
          {Object.entries(ROLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
        <Form.Select style={{ maxWidth: 180 }} aria-label="Lọc trạng thái" value={status}
          onChange={(event) => setFilter('status', event.target.value)}>
          <option value="">Mọi trạng thái</option>
          {Object.entries(STATUSES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </Form.Select>
      </Form>

      <div className="table-responsive">
        <Table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((user) => {
              const self = user.id === me?.id;
              return (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>
                    <button type="button" className="btn btn-link p-0" onClick={() => setDetailId(user.id)}>{user.name}</button>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <Form.Select size="sm" value={user.role} disabled={self} aria-label="Vai trò"
                      onChange={(event) => changeRole(user, event.target.value)}>
                      {Object.entries(ROLES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </Form.Select>
                  </td>
                  <td>{STATUSES[user.status] || user.status}</td>
                  <td className="text-nowrap">
                    <Button variant={user.is_active ? 'outline-danger' : 'outline-success'} size="sm" disabled={self}
                      onClick={() => toggle(user)}>
                      {user.is_active ? 'Khóa' : 'Mở khóa'}
                    </Button>{' '}
                    <Button variant="outline-secondary" size="sm" onClick={() => resetPassword(user)}>Đặt lại mật khẩu</Button>
                  </td>
                </tr>
              );
            })}
            {!items.length && (
              <tr>
                <td colSpan={6} className="text-center text-muted">Không có tài khoản phù hợp.</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>
      {detailId && <UserDetail id={detailId} onClose={() => setDetailId(null)} />}
    </Container>
  );
};

export default ManageUsers;
