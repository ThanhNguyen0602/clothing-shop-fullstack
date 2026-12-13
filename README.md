# TV Studio: website bán quần áo (Full-stack)

Đồ án cuối khóa Full-stack của nhóm TV Studio (Thanh, Vinh, Hiếu): website thương mại điện tử bán quần áo
có ba vai trò Khách hàng, Manager và Admin.

- **Front-end:** React 19 + Vite, React Router 7, Axios, Bootstrap 5 + React-Bootstrap
- **Back-end:** Node.js + Express 5 (CommonJS, chỉ dùng Arrow Function)
- **Database:** MySQL 8.0.16+ hoặc MariaDB 10.4+ (XAMPP), thư viện `mysql2/promise`
- **Xác thực:** JWT HS256 (access token 1 giờ) + refresh token một lần dùng (7 ngày), mật khẩu băm bcrypt

## Chạy dự án trên máy

Cần cài sẵn **Node.js 22+** và **MySQL 8** (MySQL Workbench) hoặc **XAMPP** (bấm Start ở dòng MySQL).

### 1. Cài thư viện (tại thư mục gốc)

```bash
npm install
npm install --prefix backend
npm install --prefix front-end
```

### 2. Tạo file môi trường

Sao chép `backend/.env.example` thành `backend/.env`, và `front-end/.env.example` thành `front-end/.env`.
Trong `backend/.env`, điền thông tin MySQL và đặt `JWT_SECRET` là chuỗi ngẫu nhiên tối thiểu 32 byte:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

XAMPP mặc định: user `root`, không mật khẩu (để trống `DB_PASSWORD`).

### 3. Tạo database: chạy MỘT file SQL

Mở `backend/database/schema.sql` trong MySQL Workbench hoặc phpMyAdmin rồi **Execute toàn bộ file**,
hoặc chạy bằng dòng lệnh:

```bash
mysql -u root -p < backend/database/schema.sql
```

File này tạo database `clothing_shop_db` đủ **26 bảng** và 3 vai trò (CUSTOMER, MANAGER, ADMIN).
Chạy lại nhiều lần vẫn an toàn: không xóa bảng hay dữ liệu nào.

> Database đã tạo từ `schema.sql` bản cũ (chưa có bảng `product_variants`)? Chạy thêm `npm run migrate`
> trong thư mục `backend` để bổ sung phần còn thiếu. Lệnh này tự bỏ qua bước nào đã có.

### 4. Nạp dữ liệu demo bằng seeder (tại thư mục `backend`)

```bash
npm run seed:demo           # chạy thử: chỉ in ra sẽ xóa/nạp gì, chưa đổi dữ liệu
npm run seed:demo -- --yes  # XÓA dữ liệu bán hàng hiện có rồi nạp lại từ đầu
```

Seeder nạp 6 danh mục, 20 sản phẩm (40 ảnh, 56 biến thể màu/size), 5 banner, phương thức vận chuyển
và thanh toán, cấu hình cửa hàng, 5 tài khoản mẫu, 11 đơn hàng phủ đủ trạng thái và 7 đánh giá.
Dữ liệu catalog lấy từ `backend/src/seeders/data/tv-studio-catalog.json`, ảnh nằm ở `front-end/public/images`.
Tài khoản ngoài danh sách mẫu, mã giảm giá và nhật ký hệ thống được giữ nguyên. Seeder bị chặn khi `NODE_ENV=production`.

Muốn kiểm tra database sau khi seed: mở `backend/database/kiem-tra.sql` và chạy từng câu. Tất cả đều là câu
SELECT, gồm số bảng, số dòng, tồn kho lệch, tổng tiền đơn sai, doanh thu, sản phẩm bán chạy…

### 5. Chạy cả hai phần (tại thư mục gốc)

```bash
npm run dev
```

Back-end: http://localhost:3000 · Front-end: http://localhost:5173

### 6. Kiểm thử (tại thư mục gốc)

```bash
npm test         # 123 ca kiểm thử API + 8 test front-end; cần back-end đang chạy và vừa seed:demo
npm run lint     # ESLint front-end
npm run build    # build front-end
```

`npm test` tạo thêm vài tài khoản `test…@example.com` và đơn thử. Chạy lại `npm run seed:demo -- --yes`
trước khi demo để có dữ liệu sạch.

## Tài khoản mẫu (chỉ dùng trên máy phát triển)

Mật khẩu chung: `Demo@123`

| Email                  | Vai trò  |
| ---------------------- | -------- |
| admin01@example.com    | ADMIN    |
| manager01@example.com  | MANAGER  |
| customer01@example.com | CUSTOMER |
| customer02@example.com | CUSTOMER |
| customer03@example.com | CUSTOMER |

## Biến môi trường back-end (`backend/.env`)

| Biến | Ý nghĩa |
| --- | --- |
| `PORT` | Cổng back-end, mặc định `3000` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Kết nối MySQL (`DB_NAME=clothing_shop_db`) |
| `DB_SSL`, `DB_SSL_CA` | Chỉ dùng cho MySQL trên cloud |
| `JWT_SECRET` | Bắt buộc, tối thiểu 32 byte |
| `FRONTEND_URL` | Bắt buộc: domain front-end được gọi API (CORS), nhiều domain cách nhau dấu phẩy. Để trống thì server không chạy |
| `ENABLE_MOCK_PAYMENT` | `true` để bật thanh toán online mô phỏng; luôn tắt khi `NODE_ENV=production` |
| `PAYMENT_GATEWAY_SECRET` | Khóa ký kết quả cổng thanh toán mô phỏng; bỏ trống thì dùng `JWT_SECRET` |
| `PAYMENT_TIMEOUT_MINUTES` | Số phút chờ thanh toán online trước khi đơn tự hủy, mặc định `30` |
| `TRUST_PROXY` | Đặt `1` khi chạy sau proxy (Nginx…) để giới hạn đăng nhập đọc đúng IP |

Front-end chỉ có `VITE_API_URL` (mặc định `http://localhost:3000/api`).

## Nghiệp vụ chính

- **Đặt hàng:** giỏ hàng chọn theo màu/size. Đặt đơn trong một transaction: khóa dòng tồn kho, trừ kho,
  lưu giá tại thời điểm mua. Phí ship và mã giảm giá được tính lại ở server.
- **Tồn kho:** sản phẩm có biến thể thì tồn kho của sản phẩm luôn bằng tổng tồn kho các biến thể đang bán (ACTIVE),
  kể cả khi hủy hay trả hàng của một biến thể đã ngừng bán.
- **Trạng thái đơn:** chờ thanh toán → chờ xác nhận → đã xác nhận → đang chuẩn bị → đang giao → đã giao → hoàn thành.
  Không được bỏ bước hay lùi trạng thái. Có thêm giao thất bại, yêu cầu hủy cần Manager duyệt, trả hàng/hoàn tiền.
  Mọi thay đổi trạng thái đều được ghi lịch sử.
- **Thanh toán online mô phỏng:** khách chọn "Thanh toán online (mô phỏng)" và được chuyển sang cổng **TV Pay**
  (`/payment-gateway/:id`) để xác nhận hoặc hủy. Cổng trả kết quả kèm chữ ký HMAC; server xác minh chữ ký ở
  `GET /api/payments/callback` rồi mới cập nhật đơn. Manager/Admin cũng có thể đóng vai cổng thanh toán.
  Khi `.env` tắt thanh toán mô phỏng, trang checkout ẩn lựa chọn này và server từ chối đơn online.
- **Tự hủy đơn quá hạn:** 5 phút một lần, server tự hủy các đơn online quá `PAYMENT_TIMEOUT_MINUTES` mà chưa thanh toán,
  rồi trả hàng về kho (lịch sử ghi người thực hiện là "Hệ thống"). Cùng lúc đó, server xóa các token đăng nhập đã hết hạn.
- **Bảo mật:** helmet; CORS chỉ cho phép `FRONTEND_URL`; đăng nhập và đổi mật khẩu sai quá 10 lần/15 phút thì bị chặn (429);
  thời gian phản hồi đăng nhập như nhau dù email có tồn tại hay không; token đã đăng xuất bị thu hồi;
  quên/đặt lại mật khẩu; file upload được kiểm tra chữ ký ảnh thật (JPEG/PNG/WebP) trước khi lưu.
- **Ảnh upload:** lưu ở `backend/uploads/` (không commit), database chỉ lưu đường dẫn tương đối `/uploads/...`.
  Front-end tự ghép domain của back-end, nên đổi domain không làm hỏng ảnh.
- **Chế độ bảo trì:** Admin bật trong Cài đặt. Khi bật, khách vẫn xem được sản phẩm và vẫn hủy được đơn,
  nhưng không đăng ký, sửa giỏ hay đặt hàng được (503).

Khu quản trị dùng chung đường dẫn `/management` cho Manager và Admin. Các trang chỉ dành cho Admin
(người dùng, cấu hình, nhật ký hệ thống) được chặn theo vai trò ở cả front-end và back-end.
Đường dẫn `/manager/...` và `/admin/...` tự chuyển về `/management/...`.

## Cấu trúc thư mục

```
backend/
  database/
    schema.sql       tạo database clothing_shop_db: 26 bảng + 3 vai trò (chạy một lần)
    kiem-tra.sql     câu SELECT kiểm tra dữ liệu sau khi seed
  src/
    config/          kết nối MySQL (pool)
    routes/          khai báo endpoint + middleware
    controllers/     nhận request, kiểm tra đầu vào, trả response
    services/        nghiệp vụ, điều phối transaction
    models/          câu SQL có tham số (prepared statements)
    middlewares/     requireAuth, authorize, rateLimit, maintenance, upload, errorHandler
    utils/           validation, presenters, tính tiền, withTransaction
    seeders/         demoSeeder.js (seed:demo) + data/tv-studio-catalog.json; migrate.js cho database cũ
  tests/             api-smoke.mjs (npm run test:api)
front-end/
  public/images/     ảnh sản phẩm, banner, trang chủ (seed:demo dùng đường dẫn /images/...)
  src/
    component/       header, menu, footer, thẻ sản phẩm, bộ lọc, phân trang, auth, payments, reviews
    context/ hooks/  Auth, Cart, Catalog, Settings, Toast
    layout/          PublicLayout
    pages/           home, products, auth, account, cart, orders, payments, info,
                     management/ (dashboard, sản phẩm, ảnh/biến thể, danh mục, đơn, đánh giá, banner,
                     mã giảm giá; Admin: người dùng, cấu hình, nhật ký)
    services/ utils/ config/ styles/
  tests/             test front-end (npm test)
docs/                tài liệu API, thiết kế CSDL, kiểm thử, demo, nộp bài, bộ Postman
```

Luồng xử lý một request ở back-end: **Route → Controller → Service → Model → MySQL**.

## Tài liệu

- [docs/api-documentation.md](docs/api-documentation.md): danh sách API, quyền, body, mã lỗi
- [docs/database-design.md](docs/database-design.md): 26 bảng, khóa ngoại, ràng buộc
- [docs/test-checklist.md](docs/test-checklist.md): checklist kiểm thử và kết quả
- [docs/demo-local.md](docs/demo-local.md): chạy demo trên máy với MySQL Workbench hoặc XAMPP, kịch bản demo
- [docs/nop-bai.md](docs/nop-bai.md): danh mục nộp đồ án, kiểm tra lần cuối
- [docs/deployment.md](docs/deployment.md): hướng dẫn deploy cloud (tham khảo)
- [docs/postman/clothing-shop.postman_collection.json](docs/postman/clothing-shop.postman_collection.json): bộ Postman, chạy thư mục "00. Đăng nhập" trước

## Tiến độ theo buổi

| Buổi    | Nội dung | Trạng thái |
| ------- | -------- | ---------- |
| 01      | Setup monorepo, Express, React + Vite | Hoàn thành |
| 02      | Thiết kế CSDL 26 bảng (`backend/database/schema.sql`) | Hoàn thành |
| 03      | Đăng ký, đăng nhập JWT, hồ sơ, phân quyền | Hoàn thành |
| 04      | API danh mục, sản phẩm, bộ ảnh, seeder | Hoàn thành |
| 05      | Tìm kiếm, lọc, sắp xếp, phân trang sản phẩm; `GET /api/brands` | Hoàn thành |
| 06      | Giỏ hàng, đặt hàng COD, trừ kho trong transaction | Hoàn thành |
| 07      | Quản lý đơn, hủy/hoàn kho, COD, thanh toán mô phỏng, đánh giá | Hoàn thành |
| 08      | Bố cục và điều hướng React | Hoàn thành |
| 09      | Đăng ký, đăng nhập, khôi phục phiên, bảo vệ route, hồ sơ | Hoàn thành |
| 10      | Danh sách, chi tiết sản phẩm, ảnh, đánh giá, thêm giỏ | Hoàn thành |
| 11      | Tìm kiếm, lọc, sắp xếp, phân trang đồng bộ URL; sản phẩm bán chạy; `GET /api/health` | Hoàn thành |
| 12      | Checkout (sổ địa chỉ, vận chuyển, COD/mô phỏng), lịch sử và chi tiết đơn, hủy đơn, đánh giá | Hoàn thành |
| 13      | Manager: dashboard, quản lý sản phẩm, ảnh/biến thể, danh mục | Hoàn thành |
| 14      | Manager: quản lý đơn, cập nhật trạng thái, duyệt yêu cầu hủy, lịch sử xử lý | Hoàn thành |
| 15      | Admin: quản lý người dùng (tìm kiếm, lọc, khóa/mở khóa, đổi vai trò, tạo Manager) | Hoàn thành |
| 16      | Thanh toán online mô phỏng (cổng TV Pay, chữ ký HMAC), đánh giá của tôi, kiểm duyệt có lý do | Hoàn thành |
| 17      | Dashboard thống kê; Admin cấu hình phí giao hàng, bật/tắt phương thức thanh toán | Hoàn thành |
| 18      | ESLint, kiểm thử API tự động (123 ca), bộ Postman, checklist kiểm thử | Hoàn thành |
| 19      | Demo trên máy (MySQL Workbench/XAMPP); cấu hình deploy cloud để tham khảo | Chạy trên máy, không deploy |
| 20      | Dọn source, kiểm tra responsive (390px, 768px), file SQL, danh mục nộp bài | Hoàn thành |
| Mở rộng | Giao diện TV Studio, biến thể màu/size, upload ảnh, banner, mã giảm giá, refresh token, quên mật khẩu, trả hàng/hoàn tiền, ghi chú nội bộ, in hóa đơn, nhật ký hệ thống, chế độ bảo trì, tự hủy đơn quá hạn thanh toán | Hoàn thành |

## Quy ước

- Chỉ dùng Arrow Function; back-end dùng CommonJS (`require`, `module.exports`), front-end dùng ES Module.
- Response API: `{ success: true, data }` hoặc `{ success: false, message }`.
- Tiền (DECIMAL) tính bằng số nguyên đồng/xu (`utils/orderMoney.js`), không tính bằng số thực.
- Thay đổi cấu trúc database: sửa `schema.sql` **và** thêm một bước vào `src/seeders/migrate.js` cho database cũ.
- Commit: `feat`, `fix`, `docs`, `refactor`, `style`, `test`, `chore`.
- Mỗi chức năng làm trên nhánh riêng tách từ `main`, merge bằng Pull Request (Thanh duyệt).
- Không commit `.env`.
