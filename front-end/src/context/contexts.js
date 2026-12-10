import { createContext } from 'react';

// Các Context dùng chung. Provider nằm ở context/*Context.jsx, hook đọc context nằm ở hooks/.

export const AuthContext = createContext(null);
export const CartContext = createContext(null);
export const CatalogContext = createContext(null);
export const SettingsContext = createContext(null);
export const ToastContext = createContext(null);
