# Chạy demo trên máy cá nhân (MySQL Workbench)

Nhóm demo đồ án trên máy cá nhân, database MySQL quản lý bằng MySQL Workbench (không deploy lên Internet).
Hướng dẫn deploy lên cloud vẫn để ở [deployment.md](deployment.md) nếu sau này cần.

## 1. Chuẩn bị database bằng Workbench

> **Máy dùng XAMPP:** MariaDB 10.4 của XAMPP chạy được dự án (đã kiểm thử 97/97 API đạt). Mở XAMPP Control Panel, bấm **Start** ở dòng MySQL trước khi chạy dự án.
> Mặc định XAMPP: localhost:3306, user `root`, không mật khẩu (để trống `DB_PASSWORD`). Workbench hoặc phpMyAdmin (http://localhost/phpmyadmin) đều kết nối được.

1. Mở MySQL Workbench, kết nối `Local instance MySQL80` (localhost:3306, user `root`).
2. **File > Open SQL Script** chọn `backend/database/schema.sql`, bấm biểu tượng tia sét (Execute) để chạy toàn bộ file.
   Bấm Refresh ở khung Schemas, thấy database `clothing_shop_db` có 25 bảng.
3. Tạo `backend/.env` từ `backend/.env.example`:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=<mật khẩu root của Workbench>
   DB_NAME=clothing_shop_db
   JWT_SECRET=<chuỗi ngẫu nhiên 64 ký tự>
   FRONTEND_URL=http://localhost:5173
   ENABLE_MOCK_PAYMENT=true
   ```
   Tạo `JWT_SECRET`: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
4. Trong thư mục `backend`:
   ```bash
   npm install
   npm run migrate             # thêm bảng product_variants (26 bảng)
   npm run seed:demo -- --yes  # dữ liệu demo: 20 sản phẩm, 5 tài khoản, 11 đơn, 7 đánh giá
   ```
5. Tạo `front-end/.env` từ `front-end/.env.example` (`VITE_API_URL=http://localhost:3000/api`), rồi `npm install --prefix front-end`.

## 2. Chạy và kiểm tra

```bash
npm install          # ở thư mục gốc (cài concurrently)
npm run dev          # chạy cả back-end (3000) và front-end (5173)
```

Mở http://localhost:5173. Kiểm tra nhanh trước giờ demo (mở terminal khác):

```bash
npm run test:api --prefix backend   # 97/97 đạt
```

`test:api` tạo thêm vài tài khoản và đơn thử. Chạy lại `npm run seed:demo -- --yes` trong `backend` để có dữ liệu sạch trước khi demo.

## 3. Kịch bản demo (Buổi 20)

Tài khoản (mật khẩu `Demo@123`): `customer01@example.com`, `manager01@example.com`, `admin01@example.com`.
Nên mở 2 cửa sổ trình duyệt (một cửa sổ ẩn danh) để đăng nhập Customer và Manager cùng lúc.

**Khách hàng (Vinh):**
1. Trang chủ, tìm "áo", lọc danh mục, khoảng giá, sắp xếp; URL thay đổi theo bộ lọc.
2. Mở chi tiết sản phẩm, chọn màu và size, thêm vào giỏ; số trên biểu tượng giỏ tăng.
3. Giỏ hàng: tăng số lượng, xem tạm tính và phí giao hàng. Checkout chọn địa chỉ đã lưu, **COD**, đặt hàng.
4. Đặt thêm một đơn **thanh toán online (mô phỏng)**, vào chi tiết đơn bấm "Thanh toán ngay".

**Manager (Thanh, Vinh):**
5. Mở đơn online vừa tạo, đóng vai cổng thanh toán, bấm "Thành công". Bên Customer bấm "Kiểm tra lại" thấy Đã thanh toán.
6. Quản lý đơn hàng: lọc "Chờ xác nhận", xác nhận, chuẩn bị, giao, đã giao, thu COD, hoàn thành. Customer thấy tiến trình đơn cập nhật.
7. Dashboard: doanh thu, đơn theo trạng thái, bán chạy, tồn kho thấp. Quản lý sản phẩm: thêm sản phẩm, upload ảnh, thêm biến thể màu/size.
8. Mở MySQL Workbench, chạy `SELECT stock_quantity FROM product_variants WHERE ...` để chứng minh tồn kho bị trừ khi đặt hàng và hoàn lại khi hủy đơn.

**Đánh giá và Admin (Hiếu):**
9. Customer vào đơn đã hoàn thành, viết đánh giá; trang sản phẩm cập nhật điểm trung bình.
10. Manager ẩn đánh giá kèm lý do; Customer xem lý do ở tab "Đánh giá của tôi".
11. Admin: tìm và lọc người dùng, xem chi tiết, tạo Manager, khóa tài khoản rồi thử đăng nhập bằng tài khoản đó (bị chặn).
12. Admin: đổi phí giao hàng và tắt thanh toán online trong Cấu hình; Checkout cập nhật theo. Xem Nhật ký hệ thống.

**Kỹ thuật (Thanh):** cấu trúc Router → Controller → Service → Model, transaction đặt hàng, JWT và phân quyền,
`docs/api-documentation.md`, `docs/database-design.md`, chạy bộ Postman và `npm run test:api`.
