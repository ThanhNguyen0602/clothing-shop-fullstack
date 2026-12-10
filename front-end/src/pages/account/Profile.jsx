import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Container, Row, Col, Form, Button } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import MyReviews from '../../component/reviews/MyReviews';
import './Profile.css';

const emptyAddress = { recipient_name: '', phone: '', address: '', is_default: false };

// Chữ cái đầu của họ và tên, ví dụ "Nguyễn Văn An" -> "NA".
const initials = (name = '') => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words.at(-1)] : words;
  return letters.map(word => word[0]).join('').toUpperCase() || 'TV';
};

const Profile = () => {
  const { user, setUser, logout, isManager } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const toast = useToast();
  const isCustomer = user?.role === 'customer';
  const tabs = [
    { key: 'info', label: 'Thông tin cá nhân' },
    ...(isCustomer ? [{ key: 'addresses', label: 'Sổ địa chỉ' }, { key: 'reviews', label: 'Đánh giá của tôi' }] : []),
    { key: 'password', label: 'Đổi mật khẩu' },
  ];
  // Mục đang mở nằm trên URL (?tab=) nên F5 hoặc nút Back không bị mất.
  const tab = tabs.some(item => item.key === params.get('tab')) ? params.get('tab') : 'info';
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [addresses, setAddresses] = useState([]);
  const [address, setAddress] = useState(emptyAddress);

  const refresh = useCallback(() => api.get('addresses')
    .then(response => setAddresses(response.data.data || []))
    .catch(() => {}), []);

  useEffect(() => { if (isCustomer) refresh(); }, [isCustomer, refresh]);

  const save = async event => {
    event.preventDefault();
    try {
      const response = await api.put('auth/me', form);
      setUser(response.data.data);
      toast.success('Đã lưu hồ sơ');
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const changePassword = async event => {
    event.preventDefault();
    if (pwd.newPassword !== pwd.confirm) {
      toast.error('Mật khẩu nhập lại không khớp');
      return;
    }
    try {
      await api.post('auth/change-password', { currentPassword: pwd.currentPassword, newPassword: pwd.newPassword });
      await logout();
      window.location.assign('/login');
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const addAddress = async event => {
    event.preventDefault();
    try {
      // Địa chỉ đầu tiên tự động là mặc định.
      await api.post('addresses', { ...address, is_default: address.is_default || !addresses.length });
      setAddress(emptyAddress);
      toast.success('Đã thêm địa chỉ');
      refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const removeAddress = async item => {
    if (!window.confirm('Xóa địa chỉ này?')) return;
    try {
      await api.delete(`addresses/${item.id}`);
      refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const signOut = async () => {
    await logout();
    toast.info('Bạn đã đăng xuất');
    navigate('/');
  };

  return (
    <Container className="profile-page">
      <title>Tài khoản | TV Studio</title>
      <div className="profile-layout">
        <aside className="profile-side">
          <div className="profile-user">
            <div className="profile-avatar" aria-hidden="true">{initials(user.name)}</div>
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <nav className="profile-menu" aria-label="Tài khoản của tôi">
            {tabs.map(item => (
              <Link key={item.key} to={item.key === 'info' ? '/profile' : `/profile?tab=${item.key}`}
                className={tab === item.key ? 'is-active' : ''} aria-current={tab === item.key ? 'page' : undefined}>
                {item.label}
              </Link>
            ))}
            <hr />
            {isCustomer && <Link to="/orders">Đơn hàng của tôi</Link>}
            {isCustomer && <Link to="/cart">Giỏ hàng</Link>}
            {isManager && <Link to="/management">Trang quản lý</Link>}
            <button type="button" onClick={signOut}>Đăng xuất</button>
          </nav>
        </aside>

        {tab === 'info' && (
          <section className="profile-panel">
            <h1>Thông tin cá nhân</h1>
            <p className="profile-panel__hint">Cập nhật tên và số điện thoại của bạn.</p>
            <Form onSubmit={save}>
              <Form.Group className="mb-3" controlId="profile-email">
                <Form.Label>Email</Form.Label>
                <Form.Control type="email" disabled value={user.email} />
              </Form.Group>
              <Form.Group className="mb-3" controlId="profile-name">
                <Form.Label>Họ và tên</Form.Label>
                <Form.Control required minLength={2} maxLength={100} autoComplete="name" value={form.name}
                  onChange={event => setForm({ ...form, name: event.target.value })} />
              </Form.Group>
              <Form.Group className="mb-3" controlId="profile-phone">
                <Form.Label>Số điện thoại</Form.Label>
                <Form.Control type="tel" required pattern="0\d{9,10}" autoComplete="tel" value={form.phone}
                  title="Số điện thoại bắt đầu bằng 0, gồm 10–11 chữ số"
                  onChange={event => setForm({ ...form, phone: event.target.value })} />
              </Form.Group>
              <Button type="submit" variant="dark">Lưu thay đổi</Button>
            </Form>
          </section>
        )}

        {tab === 'addresses' && (
          <section className="profile-panel">
            <h1>Sổ địa chỉ</h1>
            <p className="profile-panel__hint">
              {addresses.length
                ? 'Địa chỉ mặc định được chọn sẵn khi thanh toán.'
                : 'Chưa có địa chỉ nào. Thêm địa chỉ để thanh toán nhanh hơn.'}
            </p>
            <div className="address-list">
              {addresses.map(item => (
                <div key={item.id} className={`address-card ${Number(item.is_default) ? 'is-default' : ''}`}>
                  <div>
                    <strong>{item.recipient_name}</strong> · {item.phone}
                    {Number(item.is_default) ? <span className="address-card__badge">Mặc định</span> : null}
                    <p>{item.address}</p>
                  </div>
                  <button type="button" onClick={() => removeAddress(item)}>Xóa</button>
                </div>
              ))}
            </div>

            <h2>Thêm địa chỉ mới</h2>
            <Form onSubmit={addAddress}>
              <Row className="g-3">
                <Col sm={6}>
                  <Form.Control required aria-label="Tên người nhận" placeholder="Tên người nhận" value={address.recipient_name}
                    onChange={event => setAddress({ ...address, recipient_name: event.target.value })} />
                </Col>
                <Col sm={6}>
                  <Form.Control type="tel" required pattern="0\d{9,10}" aria-label="Số điện thoại" placeholder="Số điện thoại" value={address.phone}
                    title="Số điện thoại bắt đầu bằng 0, gồm 10–11 chữ số"
                    onChange={event => setAddress({ ...address, phone: event.target.value })} />
                </Col>
                <Col xs={12}>
                  <Form.Control required aria-label="Địa chỉ chi tiết" placeholder="Địa chỉ chi tiết" value={address.address}
                    onChange={event => setAddress({ ...address, address: event.target.value })} />
                </Col>
                <Col xs={12}>
                  <Form.Check type="checkbox" id="address-default" label="Đặt làm địa chỉ mặc định" checked={address.is_default}
                    onChange={event => setAddress({ ...address, is_default: event.target.checked })} />
                </Col>
                <Col xs={12}><Button type="submit" variant="dark">Thêm địa chỉ</Button></Col>
              </Row>
            </Form>
          </section>
        )}

        {tab === 'reviews' && (
          <section className="profile-panel">
            <h1>Đánh giá của tôi</h1>
            <p className="profile-panel__hint">Sửa hoặc xóa đánh giá đã viết. Đánh giá bị cửa hàng ẩn vẫn hiện ở đây kèm lý do.</p>
            <MyReviews />
          </section>
        )}

        {tab === 'password' && (
          <section className="profile-panel">
            <h1>Đổi mật khẩu</h1>
            <p className="profile-panel__hint">Sau khi đổi, bạn cần đăng nhập lại trên mọi thiết bị.</p>
            <Form onSubmit={changePassword}>
              <Form.Group className="mb-3" controlId="password-current">
                <Form.Label>Mật khẩu hiện tại</Form.Label>
                <Form.Control type="password" required autoComplete="current-password" value={pwd.currentPassword}
                  onChange={event => setPwd({ ...pwd, currentPassword: event.target.value })} />
              </Form.Group>
              <Form.Group className="mb-3" controlId="password-new">
                <Form.Label>Mật khẩu mới (8–72 ký tự)</Form.Label>
                <Form.Control type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={pwd.newPassword}
                  onChange={event => setPwd({ ...pwd, newPassword: event.target.value })} />
              </Form.Group>
              <Form.Group className="mb-3" controlId="password-confirm">
                <Form.Label>Nhập lại mật khẩu mới</Form.Label>
                <Form.Control type="password" required autoComplete="new-password" value={pwd.confirm}
                  isInvalid={pwd.confirm !== '' && pwd.confirm !== pwd.newPassword}
                  onChange={event => setPwd({ ...pwd, confirm: event.target.value })} />
                <Form.Control.Feedback type="invalid">Mật khẩu nhập lại không khớp.</Form.Control.Feedback>
              </Form.Group>
              <Button type="submit" variant="dark">Đổi mật khẩu</Button>
            </Form>
          </section>
        )}
      </div>
    </Container>
  );
};

export default Profile;
