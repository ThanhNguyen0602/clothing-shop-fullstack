import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Form, Spinner } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useToast } from '../../context/ToastContext';
import { dateTime } from '../../utils/format';

// Form sửa đánh giá: gửi đủ rating, title, content; không gửi status hay order_item_id.
const ReviewEditor = ({ review, onSaved, onCancel }) => {
  const toast = useToast();
  const [form, setForm] = useState({ rating: review.rating, title: review.title ?? '', content: review.content });
  const [busy, setBusy] = useState(false);

  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      await api.put(`reviews/${review.id}`, { rating: form.rating, title: form.title.trim() || null, content: form.content.trim() });
      toast.success('Đã cập nhật đánh giá');
      await onSaved();
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Form onSubmit={submit} className="mt-2">
      <Form.Select className="mb-2" value={form.rating} aria-label="Số sao"
        onChange={event => setForm({ ...form, rating: Number(event.target.value) })}>
        {[5, 4, 3, 2, 1].map(value => <option key={value} value={value}>{value} sao</option>)}
      </Form.Select>
      <Form.Control className="mb-2" maxLength={200} placeholder="Tiêu đề (tùy chọn)" value={form.title}
        onChange={event => setForm({ ...form, title: event.target.value })} />
      <Form.Control as="textarea" rows={3} className="mb-2" required maxLength={3000} value={form.content}
        onChange={event => setForm({ ...form, content: event.target.value })} />
      <div className="d-flex gap-2">
        <Button type="submit" size="sm" variant="dark" disabled={busy || !form.content.trim()}>Lưu</Button>
        <Button size="sm" variant="outline-dark" onClick={onCancel}>Hủy</Button>
      </div>
    </Form>
  );
};

// Buổi 16: danh sách đánh giá của chính Customer (cả đánh giá bị ẩn và lý do ẩn).
const MyReviews = () => {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => api.get('reviews/my-reviews', { params: { page, limit: 10 } })
    .then(response => setData(response.data.data))
    .catch(err => toast.error(apiError(err))), [page, toast]);

  useEffect(() => { load(); }, [load]);

  const remove = async review => {
    if (!window.confirm('Xóa đánh giá này? Bạn có thể viết lại từ trang chi tiết đơn hàng.')) return;
    try {
      await api.delete(`reviews/${review.id}`);
      toast.success('Đã xóa đánh giá');
      await load();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  if (!data) return <div className="text-muted"><Spinner animation="border" size="sm" /> Đang tải…</div>;
  if (!data.items.length && page === 1) return <p className="text-muted">Bạn chưa viết đánh giá nào.</p>;

  return (
    <div className="my-reviews">
      {data.items.map(review => (
        <article key={review.id} className="border-bottom py-3">
          <div className="d-flex justify-content-between flex-wrap gap-2">
            <Link to={`/products/${review.product_id}`}><strong>{review.product_name}</strong></Link>
            <small className="text-muted">Đơn {review.order_code ? review.order_code.slice(0, 12) : `#${review.order_id}`} · {dateTime(review.created_at)}</small>
          </div>
          <div aria-label={`${review.rating} sao`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</div>
          {review.status === 'hidden' && (
            <p className="small text-danger mb-1">Đánh giá đang bị ẩn{review.moderation_reason ? `: ${review.moderation_reason}` : ''}</p>
          )}
          {editing === review.id ? (
            <ReviewEditor review={review} onCancel={() => setEditing(null)}
              onSaved={async () => { setEditing(null); await load(); }} />
          ) : (
            <>
              {review.title && <p className="fw-semibold mb-1">{review.title}</p>}
              <p className="mb-2">{review.content}</p>
              <div className="d-flex gap-2">
                <Button size="sm" variant="outline-dark" onClick={() => setEditing(review.id)}>Sửa</Button>
                <Button size="sm" variant="outline-danger" onClick={() => remove(review)}>Xóa</Button>
              </div>
            </>
          )}
        </article>
      ))}
      <div className="d-flex gap-2 mt-3">
        <Button size="sm" variant="outline-dark" disabled={page === 1} onClick={() => setPage(page - 1)}>← Trước</Button>
        <Button size="sm" variant="outline-dark" disabled={!data.pagination.has_next} onClick={() => setPage(page + 1)}>Sau →</Button>
      </div>
    </div>
  );
};

export default MyReviews;
