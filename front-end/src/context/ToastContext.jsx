import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { Toast, ToastContainer } from 'react-bootstrap';
import { Link } from 'react-router-dom';

const ToastContext = createContext(null);
let nextId = 1;

// Thông báo nổi ở góc màn hình, tự tắt sau vài giây (thay cho Alert cố định).
// Dùng: const toast = useToast(); toast.success('Đã lưu'); toast.error('Lỗi');
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback(id => setToasts(list => list.filter(item => item.id !== id)), []);

  const push = useCallback((variant, message, options = {}) => {
    const id = nextId++;
    setToasts(list => [...list.slice(-3), { id, variant, message, ...options }]);
    return id;
  }, []);

  const value = useMemo(() => ({
    success: (message, options) => push('success', message, options),
    error: (message, options) => push('error', message, options),
    info: (message, options) => push('info', message, options),
  }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer position="top-end" className="tv-toasts" containerPosition="fixed">
        {toasts.map(item => (
          <Toast key={item.id} onClose={() => dismiss(item.id)} delay={item.delay || 3500} autohide
            className={`tv-toast tv-toast--${item.variant}`}>
            <Toast.Body>
              <span className="tv-toast__icon" aria-hidden="true">
                {item.variant === 'success' ? '✓' : item.variant === 'error' ? '!' : 'i'}
              </span>
              <div className="tv-toast__content">
                <p>{item.message}</p>
                {item.action && (
                  <Link to={item.action.to} onClick={() => dismiss(item.id)}>{item.action.label} →</Link>
                )}
              </div>
              <button type="button" className="tv-toast__close" aria-label="Đóng" onClick={() => dismiss(item.id)}>×</button>
            </Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast phải được dùng bên trong ToastProvider');
  return context;
};
