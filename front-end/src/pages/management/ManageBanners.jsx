import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Button, Container, Table } from 'react-bootstrap';
import BannerForm from './BannerForm';
import { bannerApi } from '../../services/bannerApi';
import { apiError, imageSrc } from '../../utils/axiosClient';
import { useToast } from '../../context/ToastContext';
import './ManageBanners.css';

const formatTime = value => (value
  ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
  : '…');

/** Trạng thái thực tế: banner đang bật vẫn có thể chưa tới giờ hoặc đã hết hạn. */
const statusOf = banner => {
  if (!banner.is_active) return { label: 'Đang ẩn', bg: 'secondary' };
  if (banner.is_visible) return { label: 'Đang hiện', bg: 'success' };
  return banner.starts_at && new Date(banner.starts_at) > new Date()
    ? { label: 'Chờ tới giờ', bg: 'warning' }
    : { label: 'Đã hết hạn', bg: 'dark' };
};

const ManageBanners = () => {
  const toast = useToast();
  const [banners, setBanners] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null: đóng, {}: thêm mới, banner: sửa
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(() => bannerApi.listAll()
    .then(data => { setBanners(data); setError(''); })
    .catch(err => setError(apiError(err))), []);

  useEffect(() => { refresh(); }, [refresh]);

  const run = async request => {
    setBusy(true);
    try {
      const response = await request();
      toast.success(response.data.message);
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = banner => {
    if (!window.confirm(`Xóa banner "${banner.title}"? Ảnh của banner cũng bị xóa.`)) return;
    run(() => bannerApi.remove(banner.id));
  };

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-start gap-3">
        <h1 className="page-title">Quản lý banner</h1>
        <Button variant="dark" onClick={() => setEditing({})}>+ Thêm banner</Button>
      </div>
      <Link to="/management">← Dashboard</Link>
      {error && <Alert variant="danger" className="mt-3">{error}</Alert>}

      {banners && (
        <Table responsive hover className="banner-table align-middle mt-4">
          <thead>
            <tr><th>Thứ tự</th><th>Ảnh</th><th>Nội dung</th><th>Thời gian</th><th>Trạng thái</th><th>Thao tác</th></tr>
          </thead>
          <tbody>
            {banners.map((banner, index) => {
              const status = statusOf(banner);
              return (
                <tr key={banner.id}>
                  <td className="text-nowrap">
                    <Button size="sm" variant="outline-dark" disabled={busy || index === 0}
                      aria-label={`Đưa ${banner.title} lên`} onClick={() => run(() => bannerApi.move(banner.id, 'up'))}>↑</Button>{' '}
                    <Button size="sm" variant="outline-dark" disabled={busy || index === banners.length - 1}
                      aria-label={`Đưa ${banner.title} xuống`} onClick={() => run(() => bannerApi.move(banner.id, 'down'))}>↓</Button>
                  </td>
                  <td><img src={imageSrc(banner.image_desktop)} alt="" className="banner-table__thumb" /></td>
                  <td className="banner-table__content">
                    <strong>{banner.title}</strong>
                    <small>{banner.link_url}</small>
                    {!banner.image_mobile && <small className="text-danger">Chưa có ảnh mobile</small>}
                  </td>
                  <td className="text-nowrap small">
                    {banner.starts_at || banner.ends_at
                      ? <>{formatTime(banner.starts_at)} →<br />{formatTime(banner.ends_at)}</>
                      : 'Luôn hiện'}
                  </td>
                  <td><Badge bg={status.bg} text={status.bg === 'warning' ? 'dark' : undefined}>{status.label}</Badge></td>
                  <td className="text-nowrap">
                    <Button size="sm" variant="outline-dark" disabled={busy} onClick={() => setEditing(banner)}>Sửa</Button>{' '}
                    <Button size="sm" variant="outline-secondary" disabled={busy}
                      onClick={() => run(() => bannerApi.setStatus(banner.id, !banner.is_active))}>
                      {banner.is_active ? 'Ẩn' : 'Hiện'}
                    </Button>{' '}
                    <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => remove(banner)}>Xóa</Button>
                  </td>
                </tr>
              );
            })}
            {!banners.length && (
              <tr><td colSpan={6} className="text-muted text-center py-4">Chưa có banner. Trang chủ đang dùng hero tĩnh.</td></tr>
            )}
          </tbody>
        </Table>
      )}

      {editing && (
        <BannerForm banner={editing.id ? editing : null} onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); refresh(); }} />
      )}
    </Container>
  );
};

export default ManageBanners;
