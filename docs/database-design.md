# Thiết kế cơ sở dữ liệu

MySQL 8.0 (hoặc MariaDB 10.4 của XAMPP), InnoDB, `utf8mb4_unicode_ci`. Tạo bằng một file `backend/database/schema.sql`: đủ 26 bảng (đã gộp `product_variants` và các cột biến thể). CSDL tạo từ schema cũ chạy thêm `npm run migrate`.

Tài liệu này sinh từ `information_schema` của database đã chạy `schema.sql`, nên khớp với cấu trúc thật.

## Quan hệ chính

```mermaid
erDiagram
  users ||--o{ addresses : "user_id"
  users ||--o{ audit_logs : "user_id"
  users ||--o{ auth_tokens : "user_id"
  carts ||--o{ cart_items : "cart_id"
  products ||--o{ cart_items : "product_id"
  product_variants ||--o{ cart_items : "variant_id"
  users ||--o{ carts : "user_id"
  categories ||--o{ categories : "parent_id"
  reviews ||--o{ comments : "review_id"
  users ||--o{ comments : "user_id"
  comments ||--o{ comments : "parent_id"
  coupons ||--o{ coupon_usages : "coupon_id"
  users ||--o{ coupon_usages : "user_id"
  orders ||--o{ coupon_usages : "order_id"
  users ||--o{ notifications : "user_id"
  products ||--o{ order_items : "product_id"
  product_variants ||--o{ order_items : "variant_id"
  orders ||--o{ order_items : "order_id"
  orders ||--o{ order_status_histories : "order_id"
  users ||--o{ order_status_histories : "changed_by"
  users ||--o{ orders : "user_id"
  shipping_methods ||--o{ orders : "shipping_method_id"
  coupons ||--o{ orders : "coupon_id"
  payment_methods ||--o{ orders : "payment_method_id"
  payment_methods ||--o{ payments : "payment_method_id"
  orders ||--o{ payments : "order_id"
  products ||--o{ product_images : "product_id"
  products ||--o{ product_variants : "product_id"
  categories ||--o{ products : "category_id"
  brands ||--o{ products : "brand_id"
  reviews ||--o{ review_images : "review_id"
  users ||--o{ reviews : "user_id"
  products ||--o{ reviews : "product_id"
  order_items ||--o{ reviews : "order_item_id"
  roles ||--o{ users : "role_id"
```

## Quy tắc nghiệp vụ trong CSDL

- Đặt hàng chạy trong transaction: khóa dòng sản phẩm/biến thể (`FOR UPDATE`), kiểm tra tồn kho, trừ kho, ghi `orders`, `order_items`, `order_status_histories`.
- Hủy đơn hoàn kho đúng một lần và chuyển các phiên `payments` đang `PENDING` sang `CANCELLED`.
- `order_items` lưu tên sản phẩm, phân loại (màu/size), đơn giá tại thời điểm mua; sửa sản phẩm sau đó không làm đổi đơn cũ.
- Tiền dùng `DECIMAL(15,2)`; mọi tổng tiền tính ở back-end.
- Ràng buộc `CHECK` (MySQL 8.0.16+) chặn giá, số lượng, tồn kho âm và số sao ngoài 1–5.

## Người dùng và phân quyền

### `roles`

Vai trò: CUSTOMER, MANAGER, ADMIN

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `name` | varchar(50) |  | UNIQUE |
| `description` | varchar(255) | có |  |
| `created_at` | datetime |  |  |

### `users`

Tài khoản; mật khẩu băm bcrypt; status ACTIVE/LOCKED/DISABLED

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `role_id` | int |  | FK → `roles.id` |
| `full_name` | varchar(100) |  |  |
| `email` | varchar(255) |  | UNIQUE |
| `phone` | varchar(20) | có | UNIQUE |
| `password_hash` | varchar(255) |  |  |
| `avatar` | varchar(500) | có |  |
| `status` | enum('ACTIVE','LOCKED','DISABLED') |  |  |
| `created_at` | datetime |  |  |
| `updated_at` | datetime |  |  |

### `addresses`

Sổ địa chỉ giao hàng của Customer

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `user_id` | int |  | FK → `users.id` |
| `recipient_name` | varchar(100) |  |  |
| `recipient_phone` | varchar(20) |  |  |
| `province` | varchar(100) |  |  |
| `district` | varchar(100) | có |  |
| `ward` | varchar(100) |  |  |
| `street_address` | varchar(255) |  |  |
| `note` | text | có |  |
| `is_default` | tinyint(1) |  |  |
| `created_at` | datetime |  |  |

### `auth_tokens`

Refresh token và token đặt lại mật khẩu (lưu dạng băm, thu hồi được)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | bigint |  | PK |
| `user_id` | int | có | FK → `users.id` |
| `kind` | enum('REFRESH','RESET','REVOKED') |  |  |
| `token_hash` | char(64) |  | UNIQUE |
| `expires_at` | datetime |  | INDEX |
| `used_at` | datetime | có |  |
| `created_at` | datetime |  |  |

## Sản phẩm

### `categories`

Danh mục cây (parent_id)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `parent_id` | int | có | FK → `categories.id` |
| `name` | varchar(100) |  |  |
| `slug` | varchar(150) | có | UNIQUE |
| `description` | text | có |  |
| `image_url` | varchar(500) | có |  |
| `status` | enum('ACTIVE','INACTIVE') |  |  |
| `display_order` | int |  |  |
| `created_at` | datetime |  |  |

### `brands`

Thương hiệu

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `name` | varchar(100) |  | UNIQUE |
| `description` | text | có |  |
| `logo_url` | varchar(500) | có |  |
| `status` | enum('ACTIVE','INACTIVE') |  |  |

### `products`

Sản phẩm; giá gốc, giá bán, tồn kho, trạng thái

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `category_id` | int |  | FK → `categories.id` |
| `brand_id` | int | có | FK → `brands.id` |
| `sku` | varchar(50) |  | UNIQUE |
| `name` | varchar(255) |  |  |
| `slug` | varchar(255) | có | UNIQUE |
| `short_description` | varchar(500) | có |  |
| `description` | text | có |  |
| `original_price` | decimal(15,2) |  |  |
| `sale_price` | decimal(15,2) |  |  |
| `stock_quantity` | int |  |  |
| `thumbnail` | varchar(500) | có |  |
| `status` | enum('ACTIVE','INACTIVE','DISCONTINUED') |  |  |
| `created_at` | datetime |  |  |
| `updated_at` | datetime |  |  |

Ràng buộc CHECK: original_price >= 0; sale_price >= 0; stock_quantity >= 0

### `product_images`

Bộ ảnh sản phẩm, một ảnh chính

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `product_id` | int |  | FK → `products.id` |
| `image_url` | varchar(500) |  |  |
| `is_primary` | tinyint(1) |  |  |
| `display_order` | int |  |  |

### `product_variants`

Biến thể màu/size, tồn kho riêng. Sản phẩm có biến thể: `products.stock_quantity` = tổng tồn kho biến thể ACTIVE.

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `product_id` | int |  | FK → `products.id` |
| `sku` | varchar(60) | có | UNIQUE |
| `color` | varchar(50) |  |  |
| `size` | varchar(20) |  |  |
| `price_adjustment` | decimal(15,2) |  |  |
| `stock_quantity` | int |  |  |
| `status` | enum('ACTIVE','INACTIVE') |  |  |
| `created_at` | datetime |  |  |
| `updated_at` | datetime |  |  |

Ràng buộc CHECK: price_adjustment >= 0; stock_quantity >= 0

## Giỏ hàng

### `carts`

Mỗi Customer một giỏ

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `user_id` | int |  | UNIQUE FK → `users.id` |
| `created_at` | datetime |  |  |
| `updated_at` | datetime |  |  |

### `cart_items`

Dòng giỏ hàng (sản phẩm + biến thể + số lượng)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `cart_id` | int |  | FK → `carts.id` |
| `product_id` | int |  | FK → `products.id` |
| `variant_id` | int | có | FK → `product_variants.id` |
| `quantity` | int |  |  |
| `created_at` | datetime |  |  |
| `variant_key` | int | có |  |

Ràng buộc CHECK: quantity > 0

## Đặt hàng và thanh toán

### `shipping_methods`

Phương thức vận chuyển

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `name` | varchar(100) |  |  |
| `description` | text | có |  |
| `base_fee` | decimal(15,2) |  |  |
| `estimated_days` | int | có |  |
| `status` | enum('ACTIVE','INACTIVE') |  |  |

Ràng buộc CHECK: base_fee >= 0

### `payment_methods`

COD, SIMULATED; Admin bật/tắt qua status

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `code` | varchar(50) |  | UNIQUE |
| `name` | varchar(100) |  |  |
| `description` | text | có |  |
| `status` | enum('ACTIVE','INACTIVE') |  |  |

### `orders`

Đơn hàng; tiền tính ở server, trạng thái đơn và trạng thái thanh toán

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `order_code` | varchar(50) |  | UNIQUE |
| `user_id` | int |  | FK → `users.id` |
| `recipient_name` | varchar(100) |  |  |
| `recipient_phone` | varchar(20) |  |  |
| `shipping_address` | text |  |  |
| `shipping_method_id` | int | có | FK → `shipping_methods.id` |
| `coupon_id` | int | có | FK → `coupons.id` |
| `subtotal` | decimal(15,2) |  |  |
| `shipping_fee` | decimal(15,2) |  |  |
| `discount_amount` | decimal(15,2) |  |  |
| `total_amount` | decimal(15,2) |  |  |
| `payment_method_id` | int |  | FK → `payment_methods.id` |
| `payment_status` | enum('UNPAID','PAID','FAILED','REFUNDED') |  |  |
| `order_status` | varchar(30) |  |  |
| `note` | text | có |  |
| `internal_note` | text | có |  |
| `cancel_reason` | text | có |  |
| `cancel_request_status` | enum('PENDING','APPROVED','REJECTED') | có |  |
| `cancel_request_reason` | text | có |  |
| `cancel_requested_at` | datetime | có |  |
| `created_at` | datetime |  |  |
| `updated_at` | datetime |  |  |

Ràng buộc CHECK: subtotal >= 0; shipping_fee >= 0; discount_amount >= 0; total_amount >= 0; order_status in ('PENDING_PAYMENT','PENDING_CONFIRMATION','CONFIRMED','PROCESSING','SHIPPING','DELIVERED','COMPLETED','CANCELLED','DELIVERY_FAILED','REFUND_REQUESTED','REFUNDED')

### `order_items`

Dòng đơn; lưu snapshot tên, giá tại thời điểm mua

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `order_id` | int |  | FK → `orders.id` |
| `product_id` | int |  | FK → `products.id` |
| `variant_id` | int | có | FK → `product_variants.id` |
| `product_name` | varchar(255) |  |  |
| `variant_label` | varchar(100) | có |  |
| `unit_price` | decimal(15,2) |  |  |
| `quantity` | int |  |  |
| `total_price` | decimal(15,2) |  |  |

Ràng buộc CHECK: unit_price >= 0; quantity > 0; total_price >= 0

### `order_status_histories`

Lịch sử chuyển trạng thái đơn

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `order_id` | int |  | FK → `orders.id` |
| `old_status` | varchar(30) | có |  |
| `new_status` | varchar(30) |  |  |
| `changed_by` | int | có | FK → `users.id` |
| `note` | text | có |  |
| `created_at` | datetime |  |  |

### `payments`

Giao dịch thanh toán (phiên mô phỏng, thu COD)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `order_id` | int |  | FK → `orders.id` |
| `payment_method_id` | int |  | FK → `payment_methods.id` |
| `transaction_code` | varchar(255) | có | UNIQUE |
| `amount` | decimal(15,2) |  |  |
| `status` | enum('PENDING','SUCCESS','FAILED','CANCELLED','REFUNDED') |  |  |
| `gateway_response` | json | có |  |
| `paid_at` | datetime | có |  |
| `created_at` | datetime |  |  |

Ràng buộc CHECK: amount >= 0

### `coupons`

Mã giảm giá

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `code` | varchar(50) |  | UNIQUE |
| `description` | text | có |  |
| `discount_type` | enum('PERCENT','FIXED') |  |  |
| `discount_value` | decimal(15,2) |  |  |
| `max_discount` | decimal(15,2) | có |  |
| `min_order_amount` | decimal(15,2) |  |  |
| `usage_limit` | int | có |  |
| `usage_per_user` | int |  |  |
| `start_date` | datetime |  |  |
| `end_date` | datetime |  |  |
| `status` | enum('ACTIVE','INACTIVE') |  |  |

Ràng buộc CHECK: discount_value >= 0; min_order_amount >= 0; (max_discount is null) or (max_discount >= 0); end_date >= start_date

### `coupon_usages`

Lượt dùng mã

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `coupon_id` | int |  | FK → `coupons.id` |
| `user_id` | int |  | FK → `users.id` |
| `order_id` | int |  | UNIQUE FK → `orders.id` |
| `discount_amount` | decimal(15,2) |  |  |
| `used_at` | datetime |  |  |

Ràng buộc CHECK: discount_amount >= 0

## Đánh giá

### `reviews`

Đánh giá gắn order_item_id; VISIBLE/HIDDEN kèm lý do

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `user_id` | int |  | FK → `users.id` |
| `product_id` | int |  | FK → `products.id` |
| `order_item_id` | int |  | UNIQUE FK → `order_items.id` |
| `rating` | tinyint |  |  |
| `title` | varchar(255) | có |  |
| `content` | text | có |  |
| `status` | enum('VISIBLE','HIDDEN') |  |  |
| `moderation_reason` | text | có |  |
| `created_at` | datetime |  |  |
| `updated_at` | datetime |  |  |

Ràng buộc CHECK: rating between 1 and 5

### `review_images`

Ảnh đánh giá (chưa dùng)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `review_id` | int |  | FK → `reviews.id` |
| `image_url` | varchar(500) |  |  |
| `created_at` | datetime |  |  |

### `comments`

Bình luận (chưa dùng)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `review_id` | int |  | FK → `reviews.id` |
| `user_id` | int |  | FK → `users.id` |
| `parent_id` | int | có | FK → `comments.id` |
| `content` | text |  |  |
| `status` | enum('VISIBLE','HIDDEN') |  |  |
| `created_at` | datetime |  |  |

## Hệ thống

### `system_settings`

Cấu hình cửa hàng dạng key/value (tên, liên hệ, phí ship, bảo trì)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `setting_key` | varchar(100) |  | UNIQUE |
| `setting_value` | text | có |  |
| `description` | varchar(255) | có |  |
| `updated_at` | datetime |  |  |

### `audit_logs`

Nhật ký thao tác của Admin

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | bigint |  | PK |
| `user_id` | int | có | FK → `users.id` |
| `action` | varchar(100) |  |  |
| `entity_type` | varchar(100) |  |  |
| `entity_id` | int | có |  |
| `old_values` | json | có |  |
| `new_values` | json | có |  |
| `ip_address` | varchar(45) | có |  |
| `created_at` | datetime |  |  |

### `notifications`

Thông báo (chưa dùng)

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `user_id` | int |  | FK → `users.id` |
| `title` | varchar(255) |  |  |
| `message` | text |  |  |
| `type` | varchar(50) |  |  |
| `reference_id` | int | có |  |
| `is_read` | tinyint(1) |  |  |
| `created_at` | datetime |  |  |

### `banners`

Banner trang chủ

| Cột | Kiểu | Null | Khóa |
|---|---|---|---|
| `id` | int |  | PK |
| `title` | varchar(120) |  |  |
| `subtitle` | varchar(200) | có |  |
| `badge_text` | varchar(40) | có |  |
| `badge_color` | varchar(7) | có |  |
| `button_text` | varchar(30) | có |  |
| `link_url` | varchar(500) |  |  |
| `text_position` | enum('left','center','right') |  |  |
| `text_theme` | enum('light','dark') |  |  |
| `image_desktop` | varchar(500) |  |  |
| `image_mobile` | varchar(500) | có |  |
| `is_active` | tinyint(1) |  |  |
| `starts_at` | datetime | có |  |
| `ends_at` | datetime | có |  |
| `display_order` | int |  | INDEX |
| `created_at` | datetime |  |  |
| `updated_at` | datetime |  |  |
