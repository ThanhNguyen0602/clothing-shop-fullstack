import { Link } from 'react-router-dom';
import { Card } from 'react-bootstrap';
import { imageSrc } from '../utils/axiosClient';
import { money, salePrice, discountPercent } from '../utils/format';

const ProductCard = ({ product }) => {
  const price = salePrice(product);
  const original = Number(product.price);
  const discount = discountPercent(product);
  const outOfStock = Number(product.available_stock ?? product.stock) <= 0;
  const sold = Number(product.sold_count || 0);
  const image = product.image || product.image_url;

  return (
    <Link to={`/products/${product.id}`} className="fashion-product-link">
      <Card className={`fashion-product-card h-100 ${outOfStock ? 'is-sold-out' : ''}`}>
        <div className="fashion-product-image">
          {image ? (
            <Card.Img src={imageSrc(image)} alt={product.name} loading="lazy" />
          ) : (
            <div className="fashion-product-placeholder"><span>TV.</span><small>FASHION COLLECTION</small></div>
          )}
          {outOfStock ? (
            <span className="fashion-product-badge">HẾT HÀNG</span>
          ) : discount > 0 ? (
            <span className="fashion-product-badge fashion-product-badge--sale">-{discount}%</span>
          ) : null}
        </div>

        <Card.Body className="fashion-product-body">
          <span className="fashion-product-category">{product.category_name || 'TV COLLECTION'}</span>
          <Card.Title className="fashion-product-name">{product.name}</Card.Title>
          <Card.Text className="fashion-product-price">
            <span className={discount ? 'is-sale' : ''}>{money(price)}</span>
            {discount > 0 && <del>{money(original)}</del>}
          </Card.Text>
          <div className="fashion-product-meta">
            {Number(product.review_count) > 0 && <span>★ {product.avg_rating}</span>}
            {sold > 0 && <span>Đã bán {sold}</span>}
          </div>
        </Card.Body>
      </Card>
    </Link>
  );
};

export default ProductCard;
