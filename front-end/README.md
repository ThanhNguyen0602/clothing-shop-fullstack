# Front-end TV Studio (React + Vite)

Giao diện của website bán quần áo. Hướng dẫn đầy đủ nằm ở [README gốc](../README.md) và [docs/](../docs).

## Lệnh

```bash
npm install
npm run dev      # http://localhost:5173, gọi API ở VITE_API_URL (mặc định http://localhost:3000/api)
npm run lint     # ESLint, phải 0 lỗi 0 cảnh báo
npm test         # kiểm thử hàm tiện ích (node --test)
npm run build    # bản build vào dist/
```

## Cấu trúc chính

- `src/pages/`: các trang theo nhóm (home, products, cart, orders, account, auth, management...)
- `src/component/`: thành phần dùng lại (payments, reviews, quản lý...)
- `src/layout/`: khung trang công khai
- `src/context/`: Auth, Cart, Catalog, Settings, Toast (đối tượng context ở `contexts.js`)
- `src/hooks/`: `useAuth`, `useCart`, `useCatalog`, `useSettings`, `useToast`
- `src/services/`, `src/utils/axiosClient.js`: gọi API
- `src/utils/`: định dạng tiền, phí ship, phân trang
