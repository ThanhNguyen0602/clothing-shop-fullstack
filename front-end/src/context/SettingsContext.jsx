import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../utils/axiosClient';
import { shippingRule } from '../utils/format';

const SettingsContext = createContext(null);

// Thông tin cửa hàng do Admin cấu hình. Chưa tải được thì giao diện dùng nội dung mặc định.
export const SettingsProvider = ({ children }) => {
  const [settings, setSettings] = useState({});

  const reload = useCallback(signal => api.get('settings', { signal })
    .then(response => setSettings(response.data.data || {}))
    .catch(error => {
      if (error.code !== 'ERR_CANCELED') console.warn('Không tải được cấu hình cửa hàng:', error.message);
    }), []);

  useEffect(() => {
    const abort = new AbortController();
    reload(abort.signal);
    return () => abort.abort();
  }, [reload]);

  const shipping = useMemo(() => shippingRule(settings), [settings]);
  const value = useMemo(() => ({ settings, reload, shipping }), [settings, reload, shipping]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};
export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings phải được dùng bên trong SettingsProvider');
  return context;
};
