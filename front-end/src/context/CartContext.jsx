import { useCallback, useEffect, useMemo, useState } from "react";
import { CartContext } from "./contexts";
import api from "../utils/axiosClient";
import { useAuth } from "../hooks/useAuth";

// Giữ giỏ hàng ở cấp app để Header hiển thị số lượng (badge) ở mọi trang.
export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  // Giỏ gắn với tài khoản đã tải nó: đăng xuất hoặc đổi tài khoản thì giỏ cũ không còn hiện.
  const [cart, setCart] = useState({ owner: null, items: [] });
  const isCustomer = user?.role === "customer";
  const owner = isCustomer ? user.id : null;
  const items = useMemo(
    () => (owner && cart.owner === owner ? cart.items : []),
    [cart, owner],
  );

  const refreshCart = useCallback(async () => {
    if (!owner) return [];
    try {
      const response = await api.get("cart");
      const data = response.data.data || [];
      setCart({ owner, items: data });
      return data;
    } catch (error) {
      console.warn("Không tải được giỏ hàng:", error.message);
      return [];
    }
  }, [owner]);

  // Đăng nhập (hoặc đổi tài khoản) thì tải giỏ của tài khoản đó.
  useEffect(() => {
    if (!owner) return undefined;
    const abort = new AbortController();
    api
      .get("cart", { signal: abort.signal })
      .then((response) => setCart({ owner, items: response.data.data || [] }))
      .catch((error) => {
        if (error.code !== "ERR_CANCELED")
          console.warn("Không tải được giỏ hàng:", error.message);
      });
    return () => abort.abort();
  }, [owner]);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + Number(item.quantity), 0),
      subtotal: items.reduce(
        (sum, item) => sum + Number(item.unit_price) * Number(item.quantity),
        0,
      ),
      refreshCart,
    }),
    [items, refreshCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
