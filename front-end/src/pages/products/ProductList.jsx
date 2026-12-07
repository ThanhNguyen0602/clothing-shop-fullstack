import { Container } from 'react-bootstrap';
import { useSearchParams } from 'react-router-dom';
import ProductBrowser from '../../component/catalog/ProductBrowser';
import { useCatalog } from '../../context/CatalogContext';

// Trang "Tất cả sản phẩm". Từ khóa tìm kiếm (?search=) chỉ hiện như một chip bộ lọc.
// Tiêu đề h1 chỉ dành cho trình đọc màn hình.
const ProductList = () => {
  const { categories } = useCatalog();
  const [params] = useSearchParams();
  const onSale = params.get('onSale') === 'true';

  return (
    <Container className="catalog-page py-3">
      <title>{`${onSale ? 'Đang giảm giá' : 'Sản phẩm'} | TV Studio`}</title>
      <h1 className="visually-hidden">{onSale ? 'Sản phẩm đang giảm giá' : 'Tất cả sản phẩm'}</h1>

      <ProductBrowser categories={categories} />
    </Container>
  );
};

export default ProductList;
