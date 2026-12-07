import axios from 'axios';

export const API_ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/$/, '');
// Ảnh tĩnh của giao diện (/images/...) nằm ở front-end/public; ảnh upload (/uploads/...) nằm ở back-end.
export const imageSrc = path => (!path ? '' : /^(https?:\/\/|\/images\/)/i.test(path)
  ? path : `${API_ROOT.replace(/\/api$/, '')}${path.startsWith('/') ? '' : '/'}${path}`);

// Phiên đăng nhập: access token (JWT 1 giờ) và refresh token (7 ngày, dùng một lần).
export const tokenStore = {
  get: () => localStorage.getItem('token'),
  refresh: () => localStorage.getItem('refreshToken'),
  save: ({ token, refreshToken }) => {
    localStorage.setItem('token', token);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
  },
  clear: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
  },
};

const axiosClient = axios.create({ baseURL: `${API_ROOT}/`, timeout: 15000 });

axiosClient.interceptors.request.use(config => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Access token hết hạn (401): đổi refresh token lấy cặp token mới rồi gửi lại request một lần.
// Nhiều request cùng lỗi 401 dùng chung một lần refresh.
let refreshing = null;
const renew = () => {
  refreshing ||= axios.post(`${API_ROOT}/auth/refresh`, { refreshToken: tokenStore.refresh() })
    .then(response => { tokenStore.save(response.data); return response.data.token; })
    .catch(error => { tokenStore.clear(); throw error; })
    .finally(() => { refreshing = null; });
  return refreshing;
};

axiosClient.interceptors.response.use(undefined, async error => {
  const { config, response } = error;
  const skip = !config || config.retried || /auth\/(login|refresh|logout)/.test(config.url || '');
  if (response?.status !== 401 || skip || !tokenStore.refresh()) throw error;
  config.retried = true;
  const token = await renew().catch(() => { throw error; });
  config.headers.Authorization = `Bearer ${token}`;
  return axiosClient(config);
});

export const apiError = err => err.response?.data?.errors?.map(e => e.message).join('; ')
  || err.response?.data?.message || 'Không thể kết nối máy chủ';

export default axiosClient;
