import { Container, Spinner } from 'react-bootstrap';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import ProductBrowser from '../../component/catalog/ProductBrowser';
import { useCatalog } from '../../context/CatalogContext';
import { collectionUrl } from '../../config/catalog';

// Trang nhóm hàng riêng: /collections/ao, /collections/quan, /collections/phu-kien.
// Lọc theo danh mục (không dùng từ khóa tìm kiếm), có thanh danh mục con ở đầu trang.
const CollectionPage = () => {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { findCollection, loaded } = useCatalog();
  const collection = findCollection(slug);
  const activeCategory = params.get('category') || '';

  if (!loaded) {
    return <div className="text-center py-5"><Spinner animation="border" size="sm" /> Đang tải danh mục…</div>;
  }
  if (!collection) {
    return (
      <Container className="empty-state">
        <h2>Không tìm thấy nhóm sản phẩm</h2>
        <Link to="/products" className="btn btn-dark mt-3">Xem tất cả sản phẩm</Link>
      </Container>
    );
  }

  const current = collection.categories.find(category => String(category.id) === activeCategory);

  return (
    <Container className="catalog-page py-3">
      <title>{`${current?.name || collection.title} | TV Studio`}</title>
      <h1 className="visually-hidden">{current?.name || collection.title}</h1>

      {collection.categories.length > 1 && (
        <nav className="subcategory-bar" aria-label={`Danh mục ${collection.label}`}>
          <Link to={collectionUrl(collection.slug)} className={!current ? 'is-active' : ''}>
            Tất cả {collection.label.toLowerCase()}
          </Link>
          {collection.categories.map(category => (
            <Link key={category.id} to={collectionUrl(collection.slug, { category: category.id })}
              className={current?.id === category.id ? 'is-active' : ''}>
              {category.name}
            </Link>
          ))}
        </nav>
      )}

      <ProductBrowser scope={collection} categories={collection.categories} ready={loaded} />
    </Container>
  );
};

export default CollectionPage;
