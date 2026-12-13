import { useContext } from 'react';
import { CatalogContext } from '../context/contexts';

export const useCatalog = () => {
  const context = useContext(CatalogContext);
  if (!context) throw new Error('useCatalog phải được dùng bên trong CatalogProvider');
  return context;
};
