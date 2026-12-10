# Hướng dẫn deploy (Buổi 19)

Mô hình: **MySQL trên cloud** ← **Express API** (dịch vụ Node.js) ← **React Vite trên Vercel**.
Các bước dưới đây dùng chung cho mọi nhà cung cấp; tên nút bấm có thể khác đôi chút.

## 1. Database MySQL

1. Tạo dịch vụ MySQL 8 (ví dụ Aiven, Railway, TiDB Cloud). Ghi lại host, port, user, password.
2. Từ máy cá nhân, chạy schema và migration lên database mới:
   ```bash
   mysql -h <host> -P <port> -u <user> -p --ssl-mode=REQUIRED < backend/database/schema.sql
   ```
   `schema.sql` tự tạo database `clothing_shop_db`. Nếu nhà cung cấp không cho tạo database mới,
   sửa hai dòng đầu file thành tên database họ cấp (ví dụ `defaultdb`) rồi đặt `DB_NAME` tương ứng.
3. Tạo file `backend/.env` trỏ tới database cloud (xem bảng biến môi trường bên dưới), rồi trong thư mục `backend`:
   ```bash
   npm run migrate
   npm run seed:demo -- --yes   # dữ liệu demo: 20 sản phẩm, 5 tài khoản mẫu, 11 đơn
   ```
   Seeder bị chặn khi `NODE_ENV=production`, nên chạy từ máy cá nhân trước khi bật production.
4. Kiểm tra: `SHOW TABLES;` ra 26 bảng.

## 2. Back-end Express

Trên Render có thể dùng Blueprint: **New > Blueprint**, chọn repo này; file `render.yaml` ở thư mục gốc đã khai báo sẵn dịch vụ, Render chỉ hỏi các biến còn trống (`DB_*`, `DB_SSL_CA`, `FRONTEND_URL`, `PUBLIC_API_ORIGIN`). `JWT_SECRET` được Render tự sinh.

Hoặc tạo Web Service thủ công từ repo GitHub:

| Mục | Giá trị |
|---|---|
| Root directory | `backend` |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check | `/api/health` |

Biến môi trường:

| Biến | Giá trị |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Thông tin MySQL ở bước 1 |
| `DB_SSL` | `true` (MySQL cloud thường bắt buộc SSL) |
| `DB_SSL_CA` | Nội dung chứng chỉ CA (PEM) nếu nhà cung cấp yêu cầu, ví dụ Aiven |
| `JWT_SECRET` | Chuỗi ngẫu nhiên 64 ký tự: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `FRONTEND_URL` | URL Vercel, ví dụ `https://tv-studio.vercel.app` (nhiều URL cách nhau dấu phẩy) |
| `TRUST_PROXY` | `1` (chạy sau proxy của nhà cung cấp, để giới hạn đăng nhập đọc đúng IP) |
| `PUBLIC_API_ORIGIN` | URL back-end, ví dụ `https://tv-studio-api.onrender.com` (để link ảnh upload đúng) |
| `NODE_ENV` | `production` |
| `ENABLE_MOCK_PAYMENT` | Xem mục 4 |

Kiểm tra: mở `https://<backend>/api/health` thấy `{"success":true,...}` và `https://<backend>/api/products` có dữ liệu.

**Ảnh upload:** ảnh lưu ở `backend/uploads`. Gói miễn phí thường dùng ổ đĩa tạm, ảnh tải lên sẽ mất khi deploy lại.
Ảnh demo nằm trong `front-end/public/images` nên không bị ảnh hưởng. Nếu cần giữ ảnh upload, dùng gói có ổ đĩa lưu trữ (persistent disk/volume) gắn vào `backend/uploads`.

## 3. Front-end trên Vercel

| Mục | Giá trị |
|---|---|
| Root directory | `front-end` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Biến môi trường | `VITE_API_URL=https://<backend>/api` |

`front-end/vercel.json` đã cấu hình chuyển mọi đường dẫn về `index.html`, nên F5 ở `/products/1` hay `/management` không bị 404.
Sau khi có URL Vercel, quay lại back-end cập nhật `FRONTEND_URL` rồi deploy lại back-end.

## 4. Thanh toán online mô phỏng trên bản live

Theo Buổi 07 và 16, thanh toán mô phỏng **bị chặn khi `NODE_ENV=production`** để không ai tạo giao dịch giả trên hệ thống thật.
Bản live vì vậy chỉ demo được COD, trừ khi nhóm chọn một trong hai cách:

- Demo thanh toán online trên máy cá nhân (`npm run dev`), bản live chỉ demo COD. **Khuyến nghị.**
- Hoặc để trống `NODE_ENV` trên server demo và đặt `ENABLE_MOCK_PAYMENT=true`. Cách này lệch tài liệu Buổi 16, cần giải thích với hội đồng.

Nếu không bật mô phỏng, Admin nên tắt "Thanh toán online (mô phỏng)" trong trang Cấu hình để Checkout chỉ hiện COD.

## 5. Kiểm tra sau deploy

```bash
API_URL=https://<backend>/api npm run test:api --prefix backend
```

Lệnh này chạy 97 ca kiểm thử trên server live (sẽ tạo vài tài khoản và đơn thử; các ca thanh toán mô phỏng sẽ báo lỗi nếu mô phỏng đang tắt).
Sau đó kiểm tra giao diện theo [test-checklist.md](test-checklist.md): khách đặt hàng COD, Manager xử lý đơn, Admin quản lý người dùng.

Tài khoản demo (mật khẩu `Demo@123`): `customer01@example.com`, `manager01@example.com`, `admin01@example.com`.
Đổi mật khẩu các tài khoản này nếu để website công khai lâu dài.
