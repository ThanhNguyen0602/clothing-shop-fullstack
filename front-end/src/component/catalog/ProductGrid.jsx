import { Row, Col, Placeholder, Card } from 'react-bootstrap';
import ProductCard from '../ProductCard';

/** Khung xương giữ đúng bố cục thẻ sản phẩm trong lúc chờ dữ liệu. */
export const ProductSkeleton = () => (
  <Card className="fashion-product-card product-skeleton h-100" aria-hidden="true">
    <div className="fashion-product-image product-skeleton__image" />
    <Card.Body className="fashion-product-body">
      <Placeholder as="p" animation="glow" className="mb-2"><Placeholder xs={4} size="sm" /></Placeholder>
      <Placeholder as="p" animation="glow" className="mb-2"><Placeholder xs={10} /></Placeholder>
      <Placeholder as="p" animation="glow" className="mb-0"><Placeholder xs={5} /></Placeholder>
    </Card.Body>
  </Card>
);

const columns = { xs: 6, md: 4 };

const ProductGrid = ({ products, loading, skeletonCount = 6, cols = columns }) => (
  <Row className="g-3 g-md-4">
    {loading
      ? Array.from({ length: skeletonCount }, (_, index) => (
        <Col key={index} {...cols}><ProductSkeleton /></Col>
      ))
      : products.map(product => (
        <Col key={product.id} {...cols}><ProductCard product={product} /></Col>
      ))}
  </Row>
);

export default ProductGrid;
