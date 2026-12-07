import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { productApi } from '../services/productApi';
import { buildCollections } from '../config/catalog';

const CatalogContext = createContext(null);

// Tải danh mục MỘT lần cho cả app: menu, trang nhóm hàng và bộ lọc dùng chung.
export const CatalogProvider = ({ children }) => {
  const [categories, setCategories] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const abort = new AbortController();
    productApi.categories(abort.signal)
      .then(response => setCategories(response.data || []))
      .catch(error => {
        if (error.code !== 'ERR_CANCELED') console.warn('Không tải được danh mục:', error.message);
      })
      .finally(() => { if (!abort.signal.aborted) setLoaded(true); });
    return () => abort.abort();
  }, []);

  const value = useMemo(() => {
    const collections = buildCollections(categories);
    const collectionOf = categoryId => collections.find(collection =>
      collection.categories.some(category => String(category.id) === String(categoryId)));
    const findCollection = slug => collections.find(collection => collection.slug === slug);
    return { categories, collections, collectionOf, findCollection, loaded };
  }, [categories, loaded]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};

export const useCatalog = () => {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog phải được dùng bên trong CatalogProvider');
  return context;
};
