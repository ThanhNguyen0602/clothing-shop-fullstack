import { useEffect, useState } from 'react';
import api from '../../utils/axiosClient';
import { date } from '../../utils/format';
import { getReviewOverview } from '../../utils/reviewRating';

const Stars = ({ value }) => (
  <span className="review-stars" aria-label={`${value} trên 5 sao`}>
    {'★'.repeat(value)}<span>{'★'.repeat(5 - value)}</span>
  </span>
);

const ProductReviews = ({ productId }) => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const abort = new AbortController();
    api.get(`products/${productId}/reviews`, { signal: abort.signal })
      .then(response => setItems(response.data.data || []))
      .catch(() => {});
    return () => abort.abort();
  }, [productId]);

  const { count, average } = getReviewOverview(items);

  return (
    <section className="product-reviews mt-5">
      <div className="product-reviews__head">
        <h3>Đánh giá khách hàng</h3>
        {average && <p><strong>{average}</strong>/5 · {count} đánh giá</p>}
      </div>
      {!items.length && <p className="text-muted">Chưa có đánh giá. Khách đã mua và nhận hàng có thể đánh giá trong mục Đơn hàng.</p>}
      {items.map(item => (
        <article key={item.id} className="review-item">
          <div className="review-item__head">
            <strong>{item.name}</strong>
            <small>{date(item.created_at)}</small>
          </div>
          <Stars value={Number(item.rating)} />
          <p>{item.content}</p>
        </article>
      ))}
    </section>
  );
};

export default ProductReviews;
