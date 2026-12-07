import api from '../utils/axiosClient';

const MANAGE = 'management/banners';

export const bannerApi = {
  /** Banner đang hiển thị ở trang chủ (công khai). */
  listPublic: signal => api.get('banners', { signal }).then(response => response.data.data || []),
  /** Toàn bộ banner cho Manager/Admin. */
  listAll: () => api.get(MANAGE).then(response => response.data.data || []),
  create: formData => api.post(MANAGE, formData),
  update: (id, formData) => api.put(`${MANAGE}/${id}`, formData),
  setStatus: (id, isActive) => api.patch(`${MANAGE}/${id}/status`, { is_active: isActive }),
  move: (id, direction) => api.patch(`${MANAGE}/${id}/order`, { direction }),
  remove: id => api.delete(`${MANAGE}/${id}`),
};
