# Tài liệu RESTful API

Back-end Express, tiền tố `/api`, mặc định `http://localhost:3000/api`.
Bộ Postman tương ứng: [postman/clothing-shop.postman_collection.json](postman/clothing-shop.postman_collection.json).

## Quy ước chung

- **Xác thực:** header `Authorization: Bearer <token>`. `token` (JWT HS256, hạn 1 giờ) và `refreshToken` lấy từ `POST /auth/login`.
- **Response thành công:** `{ "success": true, "data": ... }`, có thể kèm `message` và `pagination`.
- **Response lỗi:** `{ "success": false, "message": "..." }`.
- **Mã trạng thái:** 200 thành công, 201 tạo mới, 400 sai đầu vào, 401 thiếu hoặc hết hạn phiên, 403 sai quyền (hoặc tài khoản bị khóa, thanh toán mô phỏng đang tắt), 404 không tồn tại hoặc không thuộc về bạn, 409 vi phạm nghiệp vụ (hết hàng, sai trạng thái…), 429 gửi quá nhiều yêu cầu, 503 cửa hàng đang bảo trì.
- **Body JSON chặt:** body có trường lạ hoặc thiếu trường bắt buộc sẽ bị trả 400. ID trong JSON phải là số.
- **Tiền:** kiểu DECIMAL trả về dạng chuỗi (`"180000.00"`). Giá, phí ship, giảm giá và tổng tiền luôn tính ở server.
- **Trạng thái đơn ở response** dùng chữ thường cho front-end: `pending`, `confirmed`, `preparing`, `shipping`, `delivered`, `completed`, `cancelled`, `delivery_failed`, `refund_requested`, `refunded`.
- **Giới hạn tần suất:** đăng nhập sai 10 lần / 15 phút; đăng ký, quên mật khẩu 20 lần / 15 phút; toàn API 600 yêu cầu / phút cho mỗi IP.

Ký hiệu quyền: **Công khai**, **Đăng nhập** (mọi vai trò), **C** = Customer, **M** = Manager, **A** = Admin.

## Hệ thống

| Method | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/health` | Công khai | Kiểm tra server đang chạy |
| GET | `/settings` | Công khai | Thông tin cửa hàng, phí giao hàng (`shipping_fee`, `free_shipping_threshold`), phương thức thanh toán đang bật |
| GET | `/banners` | Công khai | Banner trang chủ đang hiển thị |

## Xác thực và tài khoản (Buổi 03, 09)

| Method | Đường dẫn | Quyền | Body / ghi chú |
|---|---|---|---|
| POST | `/auth/register` | Công khai | `{ full_name, email, phone, password }`; tạo Customer, trả 201 |
| POST | `/auth/login` | Công khai | `{ email, password }` → `{ token, refreshToken, tokenType, expiresIn, data: user }`; tài khoản khóa trả 403 |
| POST | `/auth/refresh` | Công khai | `{ refreshToken }` → token mới |
| POST | `/auth/logout` | Đăng nhập | Thu hồi refresh token và token hiện tại |
| POST | `/auth/forgot-password` | Công khai | `{ email }`; email hợp lệ luôn trả 200 để không lộ email có tồn tại hay không |
| POST | `/auth/reset-password` | Công khai | `{ token, password, confirm }` |
| GET | `/users/me` (hoặc `/auth/me`) | Đăng nhập | Hồ sơ của tôi |
| PUT | `/users/me` (hoặc `/auth/me`) | Đăng nhập | `{ full_name, phone }` |
| PUT | `/users/me/password` | Đăng nhập | `{ current_password, new_password }`; đăng xuất mọi thiết bị; sai quá 10 lần / 15 phút → 429 (chung giới hạn với đăng nhập) |

## Sổ địa chỉ (Buổi 10)

| Method | Đường dẫn | Quyền | Body / ghi chú |
|---|---|---|---|
| GET | `/addresses` | C | Danh sách địa chỉ |
| POST | `/addresses` | C | `{ recipient_name, phone (hoặc recipient_phone), address (hoặc street_address), province?, district?, ward?, note?, is_default? }` |
| PUT | `/addresses/:id` | C | Như trên |
| PATCH | `/addresses/:id/default` | C | Đặt làm mặc định |
| DELETE | `/addresses/:id` | C | Xóa |

## Danh mục, thương hiệu, sản phẩm (Buổi 04, 05, 13)

| Method | Đường dẫn | Quyền | Body / ghi chú |
|---|---|---|---|
| GET | `/categories` | Công khai | Danh mục đang hoạt động |
| GET | `/categories/all` | M, A | Cả danh mục ẩn |
| GET | `/categories/:id` | Công khai | Chi tiết |
| POST | `/categories` | M, A | `{ name, slug?, description?, image_url?, status?, display_order? }` |
| PUT | `/categories/:id` | M, A | Như trên |
| DELETE | `/categories/:id` | M, A | Danh mục còn sản phẩm trả 409 |
| GET | `/brands` | Công khai | Thương hiệu |
| GET | `/products` | Công khai | Tìm kiếm, lọc, sắp xếp, phân trang (xem bảng dưới) |
| GET | `/products/:id` | Công khai | Chi tiết: ảnh, biến thể màu/size, tồn kho, điểm đánh giá |
| POST | `/products` | M, A | `multipart/form-data`: `name, price, sale_price?, stock?, category_id, brand?, description?, short_description?, status?, image?` |
| PUT | `/products/:id` | M, A | Như trên |
| PATCH | `/products/:id/status` | M, A | `{ status: "ACTIVE" \| "INACTIVE" \| "DISCONTINUED" }` |
| DELETE | `/products/:id` | M, A | Không xóa dòng: chuyển sang `DISCONTINUED` (ngừng bán) để giữ lịch sử đơn |
| POST | `/products/:id/images` | M, A | `multipart/form-data` trường `image` (jpg, png, webp, tối đa 5 MB) |
| PATCH | `/products/:id/images/:imageId/primary` | M, A | Đặt ảnh chính |
| DELETE | `/products/:id/images/:imageId` | M, A | Xóa ảnh và file |
| POST | `/products/:id/variants` | M, A | `{ color, size, stock, price_adjustment?, sku?, status? }` |
| PUT | `/products/:id/variants/:variantId` | M, A | Như trên |
| DELETE | `/products/:id/variants/:variantId` | M, A | Xóa biến thể |
| GET | `/management/products` | M, A | Danh sách quản lý (gồm sản phẩm ẩn) |
| GET | `/management/products/:id` | M, A | Chi tiết quản lý |
| POST | `/management/products/:id/restock` | M, A | Nhập thêm hàng. Body `{ quantity: 1..100000, variant_id? }`; sản phẩm có biến thể bắt buộc `variant_id` (biến thể ACTIVE), tồn kho sản phẩm được đồng bộ lại. Ghi nhật ký `RESTOCK_PRODUCT` |
| GET | `/management/categories` | M, A | Danh mục quản lý |

**Tham số `GET /products`** (Buổi 05, 11). Tham số lạ trả 400.

| Tham số | Ví dụ | Ý nghĩa |
|---|---|---|
| `search` (hoặc `q`) | `search=ao thun` | Tìm theo tên hoặc SKU |
| `category` | `category=1` hoặc `category=1,2` | Lọc một hoặc nhiều danh mục (tối đa 50 id) |
| `brand` | `brand=1` | Lọc thương hiệu |
| `minPrice`, `maxPrice` | `minPrice=100000&maxPrice=500000` | Khoảng giá bán; min > max trả 400 |
| `inStock`, `onSale` | `inStock=true` | Còn hàng, đang giảm giá |
| `sort` | `newest` (mặc định), `price_asc`, `price_desc`, `name_asc`, `name_desc`, `best_selling` | Sắp xếp |
| `page`, `limit` | `page=1&limit=12` | Phân trang; response có `pagination: { page, limit, total, pages, hasNextPage, hasPreviousPage }` |

## Giỏ hàng và đặt hàng (Buổi 06, 12)

| Method | Đường dẫn | Quyền | Body / ghi chú |
|---|---|---|---|
| GET | `/cart` | C | Dòng giỏ kèm giá hiện tại, tồn kho còn lại |
| POST | `/cart` | C | `{ product_id, quantity, variant_id? }`; cộng dồn nếu đã có; quá tồn kho trả 409 |
| PUT | `/cart/:id` | C | `{ quantity }` |
| DELETE | `/cart/:id` | C | Xóa một dòng |
| DELETE | `/cart` | C | Xóa cả giỏ |
| GET | `/checkout/options` | C | Phương thức vận chuyển và thanh toán đang bật |
| POST | `/coupons/validate` | C | `{ code, subtotal }` → số tiền giảm dự kiến |
| POST | `/orders` | C | `{ receiver_name, receiver_phone, shipping_address, payment_method: "cod" \| "simulated", note?, coupon_code?, cart_item_ids? }`. `cart_item_ids`: chỉ đặt các dòng giỏ đã chọn (không gửi = cả giỏ); dòng không thuộc giỏ trả 409. Transaction: khóa tồn kho, trừ kho, lưu giá tại thời điểm mua, xóa dòng giỏ. COD → `pending` / `unpaid`; online → chờ thanh toán (409 nếu `.env` tắt thanh toán mô phỏng). Đơn online quá `PAYMENT_TIMEOUT_MINUTES` (mặc định 30 phút) chưa thanh toán thì server tự hủy và trả hàng về kho |
| GET | `/orders/my-orders` | C | Lịch sử đơn của tôi, mới nhất trước. `?page=1&limit=20` (tối đa 100); `pagination.has_next` báo còn trang sau |
| GET | `/orders/:id` | C (đơn của mình), M, A | Chi tiết đơn, dòng hàng, lịch sử trạng thái |
| PATCH | `/orders/:id/cancel` | C | `{ reason? }`. Đơn chờ xác nhận chưa thanh toán: hủy ngay và hoàn kho. Đơn đã xác nhận, đang chuẩn bị hoặc đã thanh toán: gửi yêu cầu hủy chờ cửa hàng duyệt |
| POST | `/orders/:id/refund-request` | C | `{ reason }`; chỉ khi đơn `delivered` |

## Thanh toán (Buổi 07, 16)

Luồng online mô phỏng (theo đề bài): Customer tạo phiên rồi được chuyển sang **cổng TV Pay** (`/payment-gateway/:orderId`), tự bấm Xác nhận hoặc Hủy. Cổng trả kết quả **kèm chữ ký HMAC-SHA256** (khóa `PAYMENT_GATEWAY_SECRET`, mặc định dùng `JWT_SECRET`); trang `/payment-result` gửi về `GET /payments/callback`, server **xác minh chữ ký** rồi mới cập nhật thanh toán và trạng thái đơn. Sửa bất kỳ tham số nào làm chữ ký sai (400). Manager/Admin vẫn có thể đóng vai cổng (Buổi 16) cho phiên khách bỏ dở. Chỉ chạy khi `ENABLE_MOCK_PAYMENT=true` và `NODE_ENV` khác `production` (nếu không: 403).

```
COD:       đặt hàng → pending/unpaid → ... → delivered → collect-cod → paid → completed
SIMULATED: đặt hàng → PENDING_PAYMENT/unpaid → Customer tạo phiên PENDING → cổng TV Pay → callback (xác minh chữ ký)
           FAILED  → đơn vẫn chờ thanh toán, payment_status failed → tạo phiên mới để thử lại
           SUCCESS → đơn pending (chờ xác nhận)/paid → Manager xử lý tiếp
```

| Method | Đường dẫn | Quyền | Body / ghi chú |
|---|---|---|---|
| GET | `/orders/:id/payments` | C (đơn của mình) | `{ order_id, payment_method, order_status, payment_status, total_amount, attempts: [...] }` |
| POST | `/orders/:id/payments` | C | `{}`; tạo hoặc dùng lại phiên `PENDING` |
| POST | `/orders/:id/payments/gateway` | C (đơn của mình) | `{ transaction_code, status: "SUCCESS" \| "FAILED" }`; thao tác của khách trên cổng. Chưa đổi đơn, trả `{ order_id, transaction_code, status, amount, signature }` |
| GET | `/payments/callback` | C (đơn của mình) | Query `order_id, transaction_code, status, signature`. Chữ ký sai 400; đúng thì cập nhật như cổng trả kết quả (gọi lại cùng kết quả vẫn 200) |
| GET | `/management/orders/:id/payments` | M, A | Như trên, cho đơn bất kỳ |
| POST | `/management/orders/:id/simulate-payment` | M, A | `{ transaction_code, status: "SUCCESS" \| "FAILED" }`; phiên đã kết thúc hoặc đơn đã hủy trả 409 |
| POST | `/management/orders/:id/collect-cod` | M, A | `{}`; ghi nhận đã thu tiền COD khi đơn `delivered` |

## Quản lý đơn hàng (Buổi 07, 14)

| Method | Đường dẫn | Quyền | Body / ghi chú |
|---|---|---|---|
| GET | `/management/orders` | M, A | Query: `status`, `search` (`#12`/`12` tìm đúng mã đơn; chữ tìm mã ORD-, tên người nhận, email), `payment_method` (`cod`/`simulated`), `from`, `to` (YYYY-MM-DD, theo ngày đặt), `cancel_request=pending`, `page`, `limit` |
| GET | `/management/orders/:id` | M, A | Chi tiết kèm giao dịch và ghi chú nội bộ |
| PATCH | `/management/orders/:id/status` | M, A | `{ status, reason? }`. Thứ tự: `confirmed` → `preparing` → `shipping` → `delivered` (hoặc `delivery_failed` → `shipping`) → `completed`; `cancelled` hoàn kho. Sai thứ tự trả 400/409 |
| PATCH | `/management/orders/:id/cancel` | M, A | `{ reason? }`; cửa hàng hủy và hoàn kho |
| PATCH | `/management/orders/:id/cancel-request` | M, A | `{ action: "approve" \| "reject", note? }` |
| PATCH | `/management/orders/:id/refund` | M, A | `{ action: "approve" \| "reject", note? }`; duyệt trả hàng thì hoàn kho |
| PATCH | `/management/orders/:id/note` | M, A | `{ internal_note }`; chỉ nhân viên thấy |
| GET | `/management/dashboard` | M, A | Query `period=day\|month\|year` (mặc định `day`). Tổng đơn, doanh thu, số sản phẩm đã bán, đơn theo trạng thái, bán chạy, sắp hết hàng (tồn 1..5), hết hàng (`out_of_stock_items`, kèm `has_variants` và `variants` ACTIVE), `revenue_series` (doanh thu đơn hoàn thành theo kỳ: 30 ngày, 12 tháng hoặc các năm) |

## Đánh giá (Buổi 07, 10, 16)

| Method | Đường dẫn | Quyền | Body / ghi chú |
|---|---|---|---|
| GET | `/products/:productId/reviews` | Công khai | Chỉ đánh giá `VISIBLE`, kèm điểm trung bình |
| POST | `/products/:productId/reviews` | C | `{ rating (1–5), content, title?, order_item_id? \| order_id? }`; chỉ khi đơn `completed` và chưa đánh giá dòng đó |
| GET | `/reviews/my-reviews` | C | Đánh giá của tôi, gồm cả đánh giá bị ẩn và `moderation_reason`; `page`, `limit` |
| PUT | `/reviews/:id` | C (của mình) | `{ rating, content, title? }`; đánh giá đang ẩn vẫn ẩn |
| DELETE | `/reviews/:id` | C (của mình) | Xóa |
| GET | `/management/reviews` (hoặc `/reviews/management`) | M, A | Mọi đánh giá, cả ẩn |
| PATCH | `/management/reviews/:id/status` | M, A | `{ status: "HIDDEN", reason }` (bắt buộc lý do) hoặc `{ status: "VISIBLE" }` |

## Banner và mã giảm giá (mở rộng)

| Method | Đường dẫn | Quyền | Ghi chú |
|---|---|---|---|
| GET, POST | `/management/banners` | M, A | Danh sách, tạo banner (`multipart/form-data`) |
| PUT, DELETE | `/management/banners/:id` | M, A | Sửa, xóa |
| PATCH | `/management/banners/:id/status`, `/management/banners/:id/order` | M, A | Ẩn/hiện, đổi thứ tự |
| GET, POST | `/management/coupons` | M, A | `{ code, discount_type: "PERCENT" \| "FIXED", discount_value, start_date, end_date, max_discount?, min_order_amount?, usage_limit?, usage_per_user?, status? }` |
| PUT, DELETE | `/management/coupons/:id` | M, A | Sửa, xóa |

## Quản trị hệ thống (Buổi 15, 17)

Tất cả cần quyền **A**. Admin không tự đổi vai trò hay tự khóa chính mình.

| Method | Đường dẫn | Body / ghi chú |
|---|---|---|
| GET | `/admin/users` | Query: `search` (email/tên), `role` (customer, manager, admin), `status` (active, locked, disabled), `page`, `limit` |
| GET | `/admin/users/:id` | Hồ sơ kèm số đơn, tổng đã thanh toán, đơn gần nhất, số đánh giá |
| POST | `/admin/managers` (hoặc `/admin/users/manager`) | `{ full_name, email, phone, password }`; luôn tạo MANAGER |
| POST | `/admin/users` | `{ full_name, email, phone, password, role: "MANAGER" \| "ADMIN" }` |
| PATCH | `/admin/users/:id/role` | `{ role }` |
| PATCH | `/admin/users/:id/status` | `{ is_active: true \| false }` hoặc `{ status: "ACTIVE" \| "LOCKED" \| "DISABLED" }`; khóa thì thu hồi mọi phiên |
| PATCH | `/admin/users/:id/password` | `{ password }`; đặt lại mật khẩu |
| GET | `/admin/audit-logs` | Query: `action`, `page`, `limit` |
| GET | `/admin/settings` | Toàn bộ cấu hình |
| PUT | `/admin/settings` | Gửi một hoặc nhiều khóa, mọi giá trị là chuỗi: `shop_name`, `contact_email`, `contact_phone`, `shop_address`, `shipping_note`, `return_policy`, `shipping_fee`, `free_shipping_threshold` (số nguyên VND, `0` = không miễn phí), `payment_cod_enabled`, `payment_online_enabled`, `maintenance_mode` (`"true"`/`"false"`), `maintenance_message`. Không cho tắt cả hai phương thức thanh toán |

## Kiểm thử

`npm run test:api` trong thư mục `backend` chạy 123 ca kiểm thử trên các API này. Kết quả và checklist: [test-checklist.md](test-checklist.md).
