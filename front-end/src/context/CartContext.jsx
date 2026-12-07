import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../utils/axiosClient';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

// Giữ giỏ hàng ở cấp app để Header hiển thị số lượng (badge) ở mọi trang.
export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const isCustomer = user?.role === 'customer';

  const refreshCart = useCallback(async () => {
    if (!isCustomer) {
      setItems([]);
      return [];
    }
    try {
      const response = await api.get('cart');
      const data = response.data.data || [];
      setItems(data);
      return data;
    } catch (error) {
      console.warn('Không tải được giỏ hàng:', error.message);
      return [];
    }
  }, [isCustomer]);

  useEffect(() => { refreshCart(); }, [refreshCart]);

  const value = useMemo(() => ({
    items,
    count: items.reduce((sum, item) => sum + Number(item.quantity), 0),
    subtotal: items.reduce((sum, item) => sum + Number(item.unit_price) * Number(item.quantity), 0),
    refreshCart,
  }), [items, refreshCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart phải được dùng bên trong CartProvider');
  return context;
};
