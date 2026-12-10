import { useCallback, useEffect, useState } from 'react';
import { Container, Table, Button, Alert, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import api, { apiError } from '../../utils/axiosClient';
import { useToast } from '../../context/ToastContext';
import { dateTime } from '../../utils/format';

// Buổi 16: Manager/Admin kiểm duyệt đánh giá. Ẩn bắt buộc nhập lý do; đánh giá ẩn
// không tính vào danh sách và điểm trung bình công khai.
const ManageReviews = () => {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const refresh = useCallback(
    () =>
      api
        .get('management/reviews')
        .then((response) => setItems(response.data.data))
        .catch((err) => setError(apiError(err))),
    []
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = async (review) => {
    const hiding = review.status === 'visible';
    let reason;

    if (hiding) {
      reason = window.prompt('Lý do ẩn đánh giá (bắt buộc, khách sẽ thấy lý do này):', 'Nội dung spam / vi phạm');
      if (reason === null) return;
      if (!reason.trim()) {
        toast.error('Vui lòng nhập lý do ẩn');
        return;
      }
    }

    try {
      await api.patch(`management/reviews/${review.id}/status`, {
        status: hiding ? 'HIDDEN' : 'VISIBLE',
        ...(hiding ? { reason: reason.trim() } : {}),
      });
      toast.success(hiding ? 'Đã ẩn đánh giá' : 'Đã hiện lại đánh giá');
      await refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const shown = filter === 'all' ? items : items.filter((item) => item.status === filter);

  return (
    <Container className="py-4">
      <title>Kiểm duyệt đánh giá | TV Studio</title>
      <h1 className="page-title">Kiểm duyệt đánh giá</h1>
      <Link to="/management">← Dashboard</Link>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form.Select className="my-3" style={{ maxWidth: 240 }} value={filter} aria-label="Lọc trạng thái"
        onChange={(event) => setFilter(event.target.value)}>
        <option value="all">Tất cả ({items.length})</option>
        <option value="visible">Đang hiển thị</option>
        <option value="hidden">Đang ẩn</option>
      </Form.Select>
      <div className="table-responsive">
        <Table>
          <thead>
            <tr>
              <th>Khách</th>
              <th>Sản phẩm</th>
              <th>Sao</th>
              <th>Nội dung</th>
              <th>Thời gian</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((review) => (
              <tr key={review.id}>
                <td>{review.user_name}</td>
                <td>
                  <Link to={`/products/${review.product_id}`}>{review.product_name}</Link>
                </td>
                <td>{review.rating}★</td>
                <td>
                  {review.title && <strong className="d-block">{review.title}</strong>}
                  {review.content}
                </td>
                <td className="small">{dateTime(review.created_at)}</td>
                <td>
                  {review.status === 'visible' ? 'Hiển thị' : 'Đang ẩn'}
                  {review.status === 'hidden' && review.moderation_reason && (
                    <small className="d-block text-muted">{review.moderation_reason}</small>
                  )}
                </td>
                <td>
                  <Button size="sm" variant={review.status === 'visible' ? 'outline-danger' : 'outline-dark'}
                    onClick={() => toggle(review)}>
                    {review.status === 'visible' ? 'Ẩn' : 'Hiện lại'}
                  </Button>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={7} className="text-center text-muted">Không có đánh giá.</td>
              </tr>
            )}
          </tbody>
        </Table>
      </div>
    </Container>
  );
};

export default ManageReviews;
