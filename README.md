# Web bán quần áo (Full-stack)

Đồ án cuối khóa Full-stack: website thương mại điện tử bán quần áo.

## Công nghệ

- Front-end: React + Vite, Axios, React Router, Bootstrap 5 + React-Bootstrap, font Be Vietnam Pro
- Back-end: Node.js + Express (CommonJS, Arrow Function)
- Database: MySQL 8.0 (`mysql2/promise`)
- Xác thực: JWT (HS256, hạn 1 giờ) + bcrypt

## Trạng thái các buổi

| Buổi    | Nội dung                                                                                                                                                                          | Trạng thái                                       |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 01      | Setup monorepo, Express, React + Vite                                                                                                                                             | Hoàn thành                                       |
| 02      | Schema 25 bảng (`backend/database/schema.sql`)                                                                                                                                    | Hoàn thành                                       |
| 03      | Đăng ký, đăng nhập JWT, hồ sơ, phân quyền                                                                                                                                         | Hoàn thành                                       |
| 04      | API danh mục, sản phẩm, bộ ảnh, seeder                                                                                                                                            | Hoàn thành                                       |
| 05      | Tìm kiếm, lọc, sắp xếp, phân trang sản phẩm; `GET /api/brands`                                                                                                                    | Hoàn thành                                       |
| 06      | Giỏ hàng, đặt hàng COD, trừ kho trong transaction                                                                                                                                 | Hoàn thành                                       |
| 07      | Quản lý đơn, hủy/hoàn kho, COD, thanh toán mô phỏng, đánh giá                                                                                                                     | Đã kiểm thử API và giao diện                     |
| 08      | Bố cục và điều hướng React                                                                                                                                                        | Đã kiểm thử API và giao diện                     |
| 09      | Đăng ký, đăng nhập, khôi phục phiên, bảo vệ route, hồ sơ                                                                                                                          | Đã kiểm thử API và giao diện                     |
| 10      | Danh sách, chi tiết sản phẩm, ảnh, đánh giá, thêm giỏ                                                                                                                             | Đã kiểm thử API và giao diện                     |
| 11      | Tìm kiếm, lọc (khoảng giá tự nhập), sắp xếp, phân trang đồng bộ URL; giỏ hàng; khối sản phẩm bán chạy (sort=best_selling) `GET /api/health`                                       | Đã kiểm thử API và giao diện                     |
| 12      | Checkout (sổ địa chỉ, vận chuyển, COD/mô phỏng), lịch sử và chi tiết đơn, hủy đơn, đánh giá                                                                                       | Đã kiểm thử API và giao diện                     |
| 13      | Manager: dashboard, quản lý sản phẩm, ảnh/biến thể, danh mục; dọn file ảnh không dùng                                                                                             | Đã kiểm thử API và giao diện                     |
| 14      | Manager: quản lý đơn, cập nhật trạng thái, duyệt yêu cầu hủy, lịch sử xử lý                                                                                                       | Đã kiểm thử API và giao diện                     |
| 15      | Admin: danh sách, tìm kiếm, lọc, xem chi tiết người dùng; khóa/mở khóa, đổi vai trò, tạo Manager                                                                                  | Đã kiểm thử API và giao diện                     |
| 16      | Thanh toán online mô phỏng (Customer tạo phiên, Manager/Admin đóng vai cổng), đánh giá của tôi, kiểm duyệt bắt buộc lý do                                                          | Đã kiểm thử API và giao diện                     |
| 17      | Dashboard thống kê (doanh thu, trạng thái đơn, bán chạy, tồn kho thấp); Admin cấu hình phí giao hàng và bật/tắt phương thức thanh toán                                              | Đã kiểm thử API và giao diện                     |
| 18      | ESLint (`npm run lint`, 0 lỗi 0 cảnh báo), kiểm thử API tự động (`npm run test:api`, 123 ca), bộ Postman, checklist kiểm thử | Hoàn thành                                       |
| 19      | Demo trên máy cá nhân với MySQL Workbench (docs/demo-local.md); cấu hình deploy cloud để sẵn (docs/deployment.md)                                                                | Chạy trên máy, không deploy                      |
| 20      | Dọn source, kiểm tra responsive (390px, 768px), file SQL đầy đủ, danh mục nộp bài (docs/nop-bai.md), video demo tự động | Hoàn thành |
| Mở rộng | Giao diện TV Studio; biến thể màu/size, upload ảnh, sổ địa chỉ, đổi mật khẩu, banner; helmet, giới hạn đăng nhập (429), refresh token, quên/đặt lại mật khẩu; mã giảm giá; yêu cầu hủy có duyệt; giao thất bại, trả hàng/hoàn tiền; ghi chú nội bộ; mua lại, in hóa đơn; Admin đặt lại mật khẩu, nhật ký hệ thống, chế độ bảo trì | Đã kiểm thử API và các trang chính               |

## Cách chạy

1. Clone repo và cài thư viện:
   ```bash
   npm install
   npm install --prefix backend
   npm install --prefix front-end
   ```
2. Tạo `backend/.env` và `front-end/.env` từ các file `.env.example`.
   Điền thông tin MySQL; đặt `JWT_SECRET` là chuỗi ngẫu nhiên tối thiểu 32 byte:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Tạo database. Cách nhanh nhất: mở `backend/database/clothing_shop_full.sql` trong MySQL Workbench (hoặc phpMyAdmin)
   rồi chạy cả file, là có đủ bảng và dữ liệu demo; khi đó bỏ qua bước 4.

   Hoặc tự dựng từ đầu: mở `backend/database/schema.sql` trong MySQL Workbench rồi Execute toàn bộ file.
   Sau đó chạy migration bổ sung bảng biến thể (tại thư mục `backend`, chạy lại nhiều lần vẫn an toàn):
   ```bash
   npm run migrate
   ```
4. Nạp dữ liệu mẫu (chạy tại thư mục `backend`).

   **Cách khuyến nghị: một lệnh nạp đủ dữ liệu cho giao diện TV Studio.**
   ```bash
   npm run seed:demo           # chạy thử: in ra sẽ xóa/nạp gì, chưa đổi dữ liệu
   npm run seed:demo -- --yes  # XÓA dữ liệu bán hàng hiện có rồi nạp lại từ đầu
   ```
   Lệnh này nạp 6 danh mục, 20 sản phẩm (40 ảnh, 56 biến thể màu/size), 5 banner và cấu hình cửa hàng,
   lấy từ `backend/src/seeders/data/tv-studio-catalog.json`; ảnh nằm ở `front-end/public/images`.
   Kèm theo là 5 tài khoản mẫu (mật khẩu `Demo@123`: `admin01`, `manager01`, `customer01`–`03` @example.com),
   địa chỉ, giỏ hàng, 11 đơn hàng phủ đủ trạng thái và 7 đánh giá (1 đánh giá đang ẩn).
   Các tài khoản không thuộc danh sách mẫu được giữ nguyên. Cần chạy `npm run migrate` trước.

   Các seeder cũ theo từng buổi học (dữ liệu khác, không dùng cùng `seed:demo`):
   ```bash
   npm run seed
   npm run verify:seed
   npm run seed:catalog
   npm run seed:search
   npm run seed:checkout
   npm run seed:payment
   npm run seed:clothing   # 20 sản phẩm quần áo mẫu
   npm run seed:variants   # màu/size cho 20 sản phẩm CL-* (cần chạy migrate trước)
   ```
   Database đã nạp dữ liệu mẫu cũ (điện thoại, laptop, danh mục "B5 …" trùng lặp)? Dọn rồi seed lại:
   ```bash
   npm run cleanup:non-fashion          # xem trước, chưa xóa
   npm run cleanup:non-fashion -- --yes # xóa thật
   npm run seed:catalog && npm run seed:search && npm run seed:variants
   npm run images:samples               # thay ảnh xám bằng ảnh minh họa quần áo
   ```
   Ảnh minh họa nằm ở `backend/public/samples`, phục vụ qua `http://localhost:3000/samples/...`.
5. Chạy cả hai phần từ thư mục gốc:

   ```bash
   npm run dev
   ```

   Back-end: http://localhost:3000 | Front-end: http://localhost:5173

6. Kiểm thử (Buổi 18), tại thư mục gốc:

   ```bash
   npm test         # 123 ca kiểm thử API + test front-end; cần server đang chạy và đã seed:demo
   npm run lint     # ESLint front-end
   npm run build    # build front-end
   ```
   `test:api` tạo thêm vài tài khoản `test…@example.com`, `mgr…@example.com` và đơn thử; chạy lại `seed:demo -- --yes` nếu muốn dữ liệu sạch.

### Thanh toán online mô phỏng

Customer chọn "Thanh toán online (mô phỏng)" khi đặt hàng và được chuyển thẳng sang cổng **TV Pay** (`/payment-gateway/:id`),
bấm "Xác nhận thanh toán" hoặc "Hủy thanh toán". Cổng trả kết quả kèm chữ ký HMAC; trang `/payment-result` gửi về
`GET /api/payments/callback`, server xác minh chữ ký rồi mới cập nhật trạng thái thanh toán và đơn hàng.
Khách bỏ dở thì vào chi tiết đơn bấm "Tiếp tục thanh toán"; Manager/Admin vẫn có thể đóng vai cổng ("Thành công"/"Thất bại").
Chỉ bật khi `ENABLE_MOCK_PAYMENT=true` và không chạy ở `NODE_ENV=production`. Khóa ký: `PAYMENT_GATEWAY_SECRET` (bỏ trống = dùng `JWT_SECRET`).

   Lần đầu sau khi cập nhật giao diện TV Studio phải chạy lại `npm install --prefix backend`
   (thêm `multer`) và `npm install --prefix front-end` (thêm `bootstrap`, `react-bootstrap`).
   Ảnh tải lên lưu ở `backend/uploads/products` (đã có trong `.gitignore`).

## Tài khoản mẫu (chỉ dùng trên máy phát triển)

| Email                  | Vai trò  | Mật khẩu |
| ---------------------- | -------- | -------- |
| customer01@example.com | CUSTOMER | Demo@123 |
| customer02@example.com | CUSTOMER | Demo@123 |
| manager01@example.com  | MANAGER  | Demo@123 |
| admin01@example.com    | ADMIN    | Demo@123 |

Seeder bị chặn khi `NODE_ENV=production`.

## Cấu trúc

```
backend/
  database/        schema.sql (25 bảng), migrations/, clothing_shop_full.sql (cấu trúc + dữ liệu demo), kiem-tra-san-pham.sql
  src/
    config/        kết nối MySQL (pool)
    routes/        khai báo endpoint + middleware
    controllers/   nhận request, kiểm tra đầu vào, trả response
    services/      nghiệp vụ, điều phối transaction (từ buổi 04)
    models/        SQL có tham số (prepared statements)
    middlewares/   requireAuth, authorize, rateLimit, maintenance, upload, errorHandler
    utils/         validation, presenters, tính tiền, withTransaction
    seeders/       dữ liệu mẫu (seed:demo dùng seeders/data/tv-studio-catalog.json)
  tests/           api-smoke.mjs (npm run test:api)
docs/              tài liệu API, thiết kế CSDL, checklist kiểm thử, bộ Postman
front-end/src/
  component/       header, menu, footer, thẻ sản phẩm, bộ lọc, phân trang, auth, payments, reviews
  context/         AuthContext, CartContext, CatalogContext, SettingsContext, ToastContext
  hooks/           useAuth, useCart, useCatalog, useSettings, useToast
  layout/          PublicLayout
  pages/           home, products, auth, account, cart, orders, info;
                   management/ (dashboard, sản phẩm, ảnh/biến thể, danh mục, đơn, đánh giá,
                   banner, mã giảm giá; Admin: người dùng, cấu hình, nhật ký)
  services/ utils/ config/ styles/
front-end/tests/   test front-end (npm test)
```

Khu quản trị dùng chung đường dẫn `/management` cho Manager và Admin; trang chỉ dành cho Admin
(người dùng, cấu hình, nhật ký) được chặn theo vai trò ở cả front-end và back-end.
Đường dẫn `/manager/...` và `/admin/...` theo kế hoạch tự chuyển về `/management/...`.

## Tài liệu

- [docs/api-documentation.md](docs/api-documentation.md): danh sách API, quyền, body, mã lỗi
- [docs/database-design.md](docs/database-design.md): 26 bảng, khóa ngoại, ràng buộc (sinh từ CSDL thật)
- [docs/test-checklist.md](docs/test-checklist.md): checklist kiểm thử Buổi 18 và kết quả
- [docs/demo-local.md](docs/demo-local.md): chạy demo trên máy với MySQL Workbench và kịch bản demo Buổi 20
- [docs/nop-bai.md](docs/nop-bai.md): danh mục nộp đồ án, tài khoản demo, kiểm tra lần cuối
- [docs/deployment.md](docs/deployment.md): hướng dẫn deploy cloud (tham khảo)
- [docs/postman/clothing-shop.postman_collection.json](docs/postman/clothing-shop.postman_collection.json): bộ Postman, chạy thư mục "00. Đăng nhập" trước

## Quy ước

- Chỉ dùng Arrow Function; CommonJS ở back-end (`require`, `module.exports`).
- Luồng module mới: Router -> Controller -> Service -> Model -> MySQL.
- Response: `{ success: true, data }` hoặc `{ success: false, message }`.
- Commit: `feat`, `fix`, `docs`, `refactor`, `style`, `test`, `chore`.
- Mỗi chức năng làm trên nhánh riêng tách từ `main`, merge bằng Pull Request (Thanh duyệt).
- Không commit `.env`.

