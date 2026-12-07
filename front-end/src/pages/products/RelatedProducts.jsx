import { useEffect, useState } from 'react';
import { productApi } from '../../services/productApi';
import ProductGrid from '../../component/catalog/ProductGrid';

const RelatedProducts = ({ categoryId, excludeId }) => {
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!categoryId) return undefined;
    const abort = new AbortController();
    productApi.featured(8, abort.signal, { category: categoryId, sort: 'best_selling' })
      .then(response => setItems((response.data || []).filter(item => String(item.id) !== String(excludeId)).slice(0, 4)))
      .catch(() => {});
    return () => abort.abort();
  }, [categoryId, excludeId]);

  if (!items.length) return null;
  return (
    <section className="related-products mt-5">
      <h3>Có thể bạn cũng thích</h3>
      <ProductGrid products={items} cols={{ xs: 6, md: 3 }} />
    </section>
  );
};

export default RelatedProducts;
