import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Table, Form, Alert, Button } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { dateTime } from '../../utils/format';

const ACTIONS = {
  CREATE_USER: 'Tạo tài khoản', CHANGE_ROLE: 'Đổi vai trò', LOCK_USER: 'Khoá tài khoản',
  UNLOCK_USER: 'Mở khoá tài khoản', RESET_PASSWORD: 'Đặt lại mật khẩu', UPDATE_SETTINGS: 'Cập nhật cấu hình',
  CREATE_COUPON: 'Tạo mã giảm giá', UPDATE_COUPON: 'Sửa mã giảm giá', DELETE_COUPON: 'Xoá mã giảm giá',
  RESTOCK_PRODUCT: 'Nhập kho sản phẩm',
};

const values = data => (data ? Object.entries(typeof data === 'string' ? JSON.parse(data) : data)
  .map(([key, value]) => `${key}: ${value}`).join(', ') : '');

// Nhật ký hệ thống (Admin): ai làm gì, lúc nào, từ IP nào.
const AuditLogs = () => {
  const [items, setItems] = useState([]);
  const [action, setAction] = useState('');
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const abort = new AbortController();
    api.get('admin/audit-logs', { params: { page, action: action || undefined }, signal: abort.signal })
      .then(response => { setItems(response.data.data || []); setHasNext(response.data.pagination?.has_next); setError(''); })
      .catch(err => { if (err.code !== 'ERR_CANCELED') setError(apiError(err)); });
    return () => abort.abort();
  }, [page, action]);

  return (
    <Container className="py-4">
      <title>Nhật ký hệ thống | TV Studio</title>
      <Link to="/management" className="back-link">← Dashboard</Link>
      <h1 className="page-title mt-2">Nhật ký hệ thống</h1>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form.Select className="my-3" style={{ maxWidth: 280 }} value={action} onChange={event => { setAction(event.target.value); setPage(1); }}>
        <option value="">Tất cả hành động</option>
        {Object.entries(ACTIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Form.Select>
      <div className="table-responsive">
        <Table hover className="align-middle small">
          <thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Đối tượng</th><th>Thay đổi</th><th>IP</th></tr></thead>
          <tbody>
            {items.map(log => (
              <tr key={log.id}>
                <td className="text-nowrap">{dateTime(log.created_at)}</td>
                <td>{log.actor_name || '—'}<div className="text-muted">{log.actor_email}</div></td>
                <td>{ACTIONS[log.action] || log.action}</td>
                <td>{log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ''}</td>
                <td>{values(log.old_values) && <div className="text-muted">Trước: {values(log.old_values)}</div>}{values(log.new_values) && <div>Sau: {values(log.new_values)}</div>}</td>
                <td>{log.ip_address}</td>
              </tr>
            ))}
          </tbody>
        </Table>
        {!items.length && <p className="text-muted text-center py-4">Chưa có nhật ký.</p>}
      </div>
      <div className="d-flex gap-2">
        <Button size="sm" variant="outline-dark" disabled={page === 1} onClick={() => setPage(page - 1)}>← Trước</Button>
        <span className="align-self-center small">Trang {page}</span>
        <Button size="sm" variant="outline-dark" disabled={!hasNext} onClick={() => setPage(page + 1)}>Sau →</Button>
      </div>
    </Container>
  );
};

export default AuditLogs;
