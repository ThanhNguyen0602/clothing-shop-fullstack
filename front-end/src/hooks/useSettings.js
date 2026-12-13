import { useContext } from 'react';
import { SettingsContext } from '../context/contexts';

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings phải được dùng bên trong SettingsProvider');
  return context;
};
