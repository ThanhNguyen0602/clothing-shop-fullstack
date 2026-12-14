# TV Studio: website bán quần áo

Đồ án Full-stack của nhóm TV Studio (Thanh, Vinh, Hiếu). Website cho phép khách xem, lọc và mua quần áo online.
Cửa hàng quản lý sản phẩm, đơn hàng và kho tại một nơi, thay cho cách ghi chép thủ công.

**Công nghệ:** React 19 + Vite, Bootstrap 5 · Node.js + Express 5 · MySQL 8 · JWT, bcrypt

## Cài đặt và chạy

**Yêu cầu:** Node.js 22+, MySQL 8 (Workbench) hoặc XAMPP.

```bash
# 1. Cài thư viện (thư mục gốc)
npm install
npm install --prefix backend
npm install --prefix front-end

# 2. Tạo file môi trường
cp backend/.env.example backend/.env
cp front-end/.env.example front-end/.env
```

Trong `backend/.env` điền:

| Biến | Ý nghĩa |
| --- | --- |
| `DB_USER`, `DB_PASSWORD` | Tài khoản MySQL (XAMPP: `root`, mật khẩu trống) |
| `JWT_SECRET` | Chuỗi ngẫu nhiên, tối thiểu 32 ký tự |
| `FRONTEND_URL` | Địa chỉ front-end, mặc định `http://localhost:5173` |

**3. Tạo database:** mở `backend/database/schema.sql` trong MySQL Workbench hoặc phpMyAdmin, chạy toàn bộ file
(file xóa database `clothing_shop_db` cũ rồi tạo lại đủ 26 bảng).

```bash
# 4. Nạp dữ liệu mẫu (thư mục backend)
npm run seed:demo -- --yes

# 5. Chạy cả hai phần (thư mục gốc)
npm run dev
```

Front-end: http://localhost:5173 · Back-end: http://localhost:3000

## Sử dụng

Tài khoản mẫu, mật khẩu chung `Demo@123`:

| Email | Vai trò | Chức năng chính |
| --- | --- | --- |
| customer01@example.com | Khách hàng | Tìm kiếm, lọc sản phẩm; giỏ hàng theo màu/size; đặt hàng COD hoặc thanh toán mô phỏng; theo dõi, hủy đơn; đánh giá |
| manager01@example.com | Quản lý | Quản lý sản phẩm, biến thể, danh mục, banner, mã giảm giá; xử lý đơn hàng; dashboard thống kê |
| admin01@example.com | Quản trị | Như Quản lý, thêm quản lý người dùng, cấu hình cửa hàng, nhật ký hệ thống |

## Cấu trúc thư mục

```
backend/
  database/schema.sql   tạo database
  src/                  routes → controllers → services → models
  src/seeders/          dữ liệu mẫu (seed:demo)
front-end/
  src/pages/            các trang (management/ cho Quản lý, Quản trị)
  src/component/        component dùng chung
docs/                   tài liệu API, thiết kế database, bộ Postman
```

## Quy tắc làm việc nhóm

- Mỗi chức năng làm trên nhánh riêng tách từ `main`, merge qua Pull Request (Thanh duyệt).
- Commit bắt đầu bằng `feat`, `fix`, `docs`, `refactor`, `style`, `test` hoặc `chore`.
- Chỉ dùng Arrow Function. Không commit file `.env`.
- Trước khi tạo PR: `npm run lint` và `npm test` (cần back-end đang chạy).
