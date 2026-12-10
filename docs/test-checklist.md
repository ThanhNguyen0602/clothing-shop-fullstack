# Checklist kiểm thử (Buổi 18)

Môi trường: MySQL 8.0.46, Node 22, dữ liệu `npm run seed:demo -- --yes`. Ngày chạy: 10/12/2026.

## Tổng hợp

| Hạng mục | Công cụ | Kết quả |
|---|---|---|
| Kiểm thử API tự động | `npm run test:api` (backend/tests/api-smoke.mjs) | 97/97 đạt |
| Bộ Postman | `docs/postman/clothing-shop.postman_collection.json` (newman) | 66 request, 61/61 assertion đạt |
| Test front-end | `npm test --prefix front-end` | 8/8 đạt |
| Lint | `npm run lint --prefix front-end` | 0 lỗi (17 cảnh báo luật React Compiler) |
| Build | `npm run build --prefix front-end` | Thành công, không cảnh báo kích thước |
| Giao diện | Playwright (Chromium), 4 vai trò, màn 1366px và 390px | 36 trang, không lỗi JS/API |

## Kiểm thử giao diện (thủ công + Playwright)

| # | Tình huống | Kết quả |
|---|---|---|
| 1 | Khách xem trang chủ, danh sách, chi tiết sản phẩm; bộ lọc đồng bộ URL | Đạt |
| 2 | Khách vào /cart, /orders, /management bị chuyển tới /login | Đạt |
| 3 | Đăng nhập chuyển hướng theo vai trò (Customer về /, Manager/Admin về /management) | Đạt |
| 4 | Customer vào /management ra trang 403; Manager vào trang Người dùng ra 403 | Đạt |
| 5 | Chi tiết sản phẩm bắt chọn màu và size trước khi thêm giỏ | Đạt |
| 6 | Thêm giỏ, tăng giảm số lượng, tạm tính, gợi ý miễn phí giao hàng | Đạt |
| 7 | Checkout: chọn địa chỉ đã lưu, COD hoặc online, đặt hàng thành công, ra trang /order-success/:id | Đạt |
| 8 | Customer bấm "Thanh toán ngay" tạo phiên; Manager bấm "Thành công"; đơn chuyển Đã thanh toán | Đạt |
| 9 | Tab "Đánh giá của tôi" hiện đánh giá kèm lý do ẩn; sửa, xóa được | Đạt |
| 10 | Admin: tìm, lọc người dùng, xem chi tiết, khóa/mở khóa, đổi vai trò, tạo Manager | Đạt |
| 11 | Admin: cấu hình phí giao hàng, bật/tắt phương thức thanh toán; Checkout chỉ hiện phương thức đang bật | Đạt |
| 12 | Dashboard: số liệu, đơn theo trạng thái, bán chạy, cảnh báo tồn kho thấp | Đạt |
| 13 | /manager/... và /admin chuyển về /management/... | Đạt |
| 14 | Responsive màn 390px: trang chủ, danh sách, chi tiết sản phẩm hiển thị đúng | Đạt |

## Chi tiết kiểm thử API

### Buổi 01 – Hệ thống

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| health | 200 | 200 | Đạt |

### Buổi 03 – Xác thực, phân quyền

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| register | 201 | 201 | Đạt |
| register dup email | 409 | 400,409 | Đạt |
| login sai mk | 401 | 401 | Đạt |
| GET users/me | 200 | 200 | Đạt |
| GET users/me no token | 401 | 401 | Đạt |
| PUT users/me | 200 | 200 | Đạt |
| customer vào admin | 403 | 403 | Đạt |
| manager vào admin | 403 | 403 | Đạt |

### Buổi 04 – Danh mục, sản phẩm

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| GET categories | 200 | 200 | Đạt |
| POST category (manager) | 201 | 201 | Đạt |
| PUT category | 200 | 200 | Đạt |
| DELETE category | 200 | 200,204 | Đạt |
| POST category (customer) | 403 | 403 | Đạt |
| GET products | 200 | 200 | Đạt |
| GET product/:id | 200 | 200 | Đạt |
| GET product/999999 | 404 | 404 | Đạt |

### Buổi 05 – Tìm kiếm, lọc, phân trang

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| search=ao | 200 | 200 | Đạt |
| category=1 | 200 | 200 | Đạt |
| minPrice=100000&maxPrice=500000 | 200 | 200 | Đạt |
| sort=price_asc | 200 | 200 | Đạt |
| sort=price_desc | 200 | 200 | Đạt |
| sort=newest | 200 | 200 | Đạt |
| sort=best_selling | 200 | 200 | Đạt |
| page=1&limit=5 | 200 | 200 | Đạt |
| brand=1 | 200 | 200 | Đạt |
| minPrice=500000&maxPrice=100 | 400 | 400,200 | Đạt |
| brands | 200 | 200 | Đạt |

### Buổi 06 – Giỏ hàng, đặt hàng, tồn kho

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| GET cart | 200 | 200 | Đạt |
| POST cart | 200 | 200,201 | Đạt |
| PUT cart/:id | 200 | 200 | Đạt |
| POST cart quá tồn kho | 409 | 400,409 | Đạt |
| checkout options | 200 | 200 | Đạt |
| POST orders COD | 201 | 201 | Đạt |
| trừ kho: 22 -> 20 (đặt 2) | — | — | Đạt |
| my-orders | 200 | 200 | Đạt |
| orders/:id | 200 | 200 | Đạt |
| xem đơn người khác | 404 | 403,404 | Đạt |
| đặt hàng giỏ rỗng | 409 | 400,409 | Đạt |

### Buổi 07 – Quản lý đơn, thanh toán, đánh giá

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| manager list orders | 200 | 200 | Đạt |
| manager order detail | 200 | 200 | Đạt |
| customer hủy đơn | 200 | 200 | Đạt |
| hoàn kho khi hủy: 20 -> 22 | — | — | Đạt |
| đặt đơn simulated | 201 | 201 | Đạt |
| tạo đánh giá đơn đã nhận | 201 | 201 | Đạt |
| đánh giá khi chưa mua | 400 | 400,403,409 | Đạt |
| GET reviews sp | 200 | 200 | Đạt |
| sửa đánh giá | 200 | 200 | Đạt |
| xóa đánh giá | 200 | 200,204 | Đạt |

### Buổi 13 – Khu quản lý

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| dashboard | 200 | 200 | Đạt |
| management products | 200 | 200 | Đạt |
| customer vào management | 403 | 403 | Đạt |

### Buổi 14 – Xử lý đơn hàng

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| manager -> confirmed | 200 | 200 | Đạt |
| manager -> preparing | 200 | 200 | Đạt |
| manager -> shipping | 200 | 200 | Đạt |
| manager -> delivered | 200 | 200 | Đạt |
| manager -> completed | 200 | 200 | Đạt |
| chuyển trạng thái ngược | 400 | 400,409 | Đạt |

### Buổi 15 – Quản trị người dùng

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| admin users | 200 | 200 | Đạt |
| chi tiết user | 200 | 200 | Đạt |
| chi tiết user không tồn tại | 404 | 404 | Đạt |
| manager xem chi tiết user | 403 | 403 | Đạt |
| tạo manager | 201 | 201 | Đạt |
| khóa user | 200 | 200 | Đạt |
| mở khóa user | 200 | 200 | Đạt |
| đổi role | 200 | 200 | Đạt |
| audit logs | 200 | 200 | Đạt |

### Buổi 16 – Thanh toán online, đánh giá

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| GET payments của đơn (customer) | 200 | 200 | Đạt |
| snapshot có payment_method/order_status/total_amount | — | — | Đạt |
| customer không tự gửi SUCCESS | 404 | 401,403,404 | Đạt |
| customer xem giao dịch đơn người khác | 404 | 404 | Đạt |
| customer tạo phiên | 200 | 200 | Đạt |
| customer gọi API cổng của manager | 403 | 403 | Đạt |
| manager xem giao dịch | 200 | 200 | Đạt |
| cổng trả FAILED | 200 | 200 | Đạt |
| kết quả muộn cho phiên đã kết thúc | 409 | 409 | Đạt |
| customer tạo phiên mới sau FAILED | 200 | 200 | Đạt |
| cổng trả SUCCESS | 200 | 200 | Đạt |
| sau SUCCESS: PENDING_CONFIRMATION/PAID | — | — | Đạt |
| ẩn đánh giá thiếu lý do | 400 | 400 | Đạt |
| manager ẩn đánh giá | 200 | 200 | Đạt |
| my-reviews có cả đánh giá ẩn | 200 | 200 | Đạt |
| my-reviews trả lý do ẩn | — | — | Đạt |
| my-reviews không nhận user_id | 400 | 400 | Đạt |
| manager list reviews | 200 | 200 | Đạt |

### Buổi 17 – Cấu hình hệ thống

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| admin settings GET | 200 | 200 | Đạt |
| public settings | 200 | 200 | Đạt |
| phí ship sai định dạng | 400 | 400 | Đạt |
| tắt cả 2 phương thức | 400 | 400 | Đạt |
| đặt phí ship 45000, miễn phí từ 0 | 200 | 200 | Đạt |
| checkout chỉ còn COD khi tắt online | — | — | Đạt |
| đặt đơn online khi đã tắt | 409 | 409 | Đạt |
| đặt đơn COD với phí mới | 201 | 201 | Đạt |
| phí ship theo cấu hình: 45000.00 | — | — | Đạt |
| khôi phục cấu hình | 200 | 200 | Đạt |

### Mở rộng

| Tình huống | Mã nhận | Mong đợi | Kết quả |
|---|---|---|---|
| coupons public | 404 | 200,404 | Đạt |
| logout | 200 | 200,204,400 | Đạt |

## Còn lại cần kiểm thử

- Chạy lại toàn bộ trên môi trường deploy (Buổi 19).
- Kiểm thử responsive trên máy tính bảng thật và trình duyệt Safari.
- Tình huống hai khách cùng mua món cuối cùng một lúc (khóa dòng tồn kho đã có, chưa có kịch bản tự động).
