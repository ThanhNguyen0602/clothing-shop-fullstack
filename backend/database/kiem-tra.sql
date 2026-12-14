-- =====================================================================
-- KIỂM TRA CSDL clothing_shop_db sau khi chạy schema.sql và `npm run seed:demo -- --yes`.
-- MySQL Workbench: File → Open SQL Script → chọn file này; đặt con trỏ vào MỘT câu rồi
-- bấm Ctrl + Enter để chạy riêng câu đó (hoặc Execute cả file để xem tất cả kết quả).
-- Tất cả là câu SELECT: chỉ đọc, không sửa dữ liệu. Câu sửa dữ liệu (nếu cần) để ở cuối,
-- đã comment lại, chỉ bỏ comment khi thật sự muốn chạy.
-- =====================================================================

SET NAMES utf8mb4;
USE clothing_shop_db;


-- =====================================================================
-- 1. CẤU TRÚC
-- =====================================================================

-- 1.1 Đủ 26 bảng chưa?
SELECT COUNT(*) AS so_bang
FROM information_schema.tables
WHERE table_schema = DATABASE();

-- 1.2 Số dòng của từng bảng (sau seed:demo: 20 sản phẩm, 56 biến thể, 11 đơn, 7 đánh giá...)
SELECT 'roles' AS bang, COUNT(*) AS so_dong FROM roles
UNION ALL SELECT 'users', COUNT(*) FROM users
UNION ALL SELECT 'addresses', COUNT(*) FROM addresses
UNION ALL SELECT 'categories', COUNT(*) FROM categories
UNION ALL SELECT 'brands', COUNT(*) FROM brands
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'product_images', COUNT(*) FROM product_images
UNION ALL SELECT 'product_variants', COUNT(*) FROM product_variants
UNION ALL SELECT 'banners', COUNT(*) FROM banners
UNION ALL SELECT 'carts', COUNT(*) FROM carts
UNION ALL SELECT 'cart_items', COUNT(*) FROM cart_items
UNION ALL SELECT 'shipping_methods', COUNT(*) FROM shipping_methods
UNION ALL SELECT 'payment_methods', COUNT(*) FROM payment_methods
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'reviews', COUNT(*) FROM reviews
UNION ALL SELECT 'system_settings', COUNT(*) FROM system_settings;


-- =====================================================================
-- 2. TÀI KHOẢN
-- =====================================================================

-- 2.1 Tài khoản theo vai trò (tài khoản mẫu: mật khẩu Demo@123)
SELECT u.id, u.email, u.full_name, r.name AS vai_tro, u.status
FROM users u JOIN roles r ON r.id = u.role_id
ORDER BY r.id DESC, u.id;


-- =====================================================================
-- 3. SẢN PHẨM VÀ TỒN KHO
-- =====================================================================

-- 3.1 Danh sách sản phẩm: danh mục, giá, tồn kho, số ảnh, số biến thể đang bán
SELECT p.id, p.sku, p.name, c.name AS danh_muc, p.sale_price AS gia_ban, p.stock_quantity AS ton_kho,
  p.status,
  (SELECT COUNT(*) FROM product_images i WHERE i.product_id = p.id) AS so_anh,
  (SELECT COUNT(*) FROM product_variants v WHERE v.product_id = p.id AND v.status = 'ACTIVE') AS bien_the_ban
FROM products p JOIN categories c ON c.id = p.category_id
ORDER BY p.id;

-- 3.2 Tồn kho lệch: sản phẩm có biến thể thì tồn kho phải = tổng biến thể ACTIVE.
--     Kết quả RỖNG là đúng.
SELECT p.id, p.name, p.stock_quantity AS ton_kho_san_pham, v.tong_bien_the_active
FROM products p
JOIN (SELECT product_id, SUM(CASE WHEN status = 'ACTIVE' THEN stock_quantity ELSE 0 END)
        AS tong_bien_the_active
      FROM product_variants GROUP BY product_id) v ON v.product_id = p.id
WHERE p.stock_quantity <> v.tong_bien_the_active;

-- 3.3 Sắp hết hàng (tồn kho <= 5), sản phẩm đang bán
SELECT id, sku, name, stock_quantity AS ton_kho
FROM products
WHERE status = 'ACTIVE' AND stock_quantity <= 5
ORDER BY stock_quantity, id;

-- 3.4 Sản phẩm chưa có ảnh. Kết quả RỖNG là đúng.
SELECT p.id, p.name
FROM products p
WHERE NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id = p.id);

-- 3.5 Ảnh upload còn lưu kèm domain (http://.../uploads/...): đổi domain sẽ hỏng ảnh.
--     Bản mới chỉ lưu /uploads/...; dữ liệu cũ sửa bằng câu 6.2 ở cuối file.
SELECT 'product_images' AS bang, id, image_url AS duong_dan FROM product_images
WHERE image_url LIKE 'http%/uploads/%'
UNION ALL SELECT 'products.thumbnail', id, thumbnail FROM products
WHERE thumbnail LIKE 'http%/uploads/%'
UNION ALL SELECT 'banners', id, image_desktop FROM banners
WHERE image_desktop LIKE 'http%/uploads/%' OR image_mobile LIKE 'http%/uploads/%';


-- =====================================================================
-- 4. ĐƠN HÀNG VÀ DOANH THU
-- =====================================================================

-- 4.1 Số đơn theo trạng thái
SELECT order_status AS trang_thai, payment_status AS thanh_toan, COUNT(*) AS so_don
FROM orders
GROUP BY order_status, payment_status
ORDER BY so_don DESC;

-- 4.2 Tiền đơn sai: tổng tiền phải = tạm tính + phí ship - giảm giá. Kết quả RỖNG là đúng.
SELECT id, order_code, subtotal, shipping_fee, discount_amount, total_amount
FROM orders
WHERE total_amount <> subtotal + shipping_fee - discount_amount;

-- 4.3 Tạm tính sai: subtotal phải = tổng thành tiền các dòng hàng. Kết quả RỖNG là đúng.
SELECT o.id, o.order_code, o.subtotal, SUM(i.total_price) AS tong_dong_hang
FROM orders o JOIN order_items i ON i.order_id = o.id
GROUP BY o.id, o.order_code, o.subtotal
HAVING o.subtotal <> SUM(i.total_price);

-- 4.4 Doanh thu đã thu tiền (đơn đã thanh toán, không tính đơn hủy/hoàn tiền)
SELECT COUNT(*) AS so_don, COALESCE(SUM(total_amount), 0) AS doanh_thu
FROM orders
WHERE payment_status = 'PAID' AND order_status NOT IN ('CANCELLED', 'REFUNDED');

-- 4.5 Top 5 sản phẩm bán chạy (theo số lượng, chỉ đơn không bị hủy)
SELECT i.product_id, i.product_name, SUM(i.quantity) AS da_ban
FROM order_items i JOIN orders o ON o.id = i.order_id
WHERE o.order_status NOT IN ('CANCELLED', 'REFUNDED')
GROUP BY i.product_id, i.product_name
ORDER BY da_ban DESC, i.product_id
LIMIT 5;

-- 4.6 Đơn online đang chờ thanh toán và đã chờ bao lâu.
--     Server tự hủy đơn quá PAYMENT_TIMEOUT_MINUTES (mặc định 30 phút) và trả hàng về kho.
SELECT id, order_code, total_amount, created_at,
  TIMESTAMPDIFF(MINUTE, created_at, NOW()) AS so_phut_da_cho
FROM orders
WHERE order_status = 'PENDING_PAYMENT'
ORDER BY created_at;

-- 4.7 Lịch sử trạng thái của một đơn (đổi số 1 thành id đơn cần xem)
SELECT h.created_at, h.old_status AS tu, h.new_status AS sang,
  COALESCE(u.email, 'Hệ thống') AS nguoi_doi, h.note
FROM order_status_histories h LEFT JOIN users u ON u.id = h.changed_by
WHERE h.order_id = 1
ORDER BY h.id;


-- =====================================================================
-- 5. ĐÁNH GIÁ, PHƯƠNG THỨC, CẤU HÌNH
-- =====================================================================

-- 5.1 Đánh giá: điểm trung bình và số đánh giá đang hiện của từng sản phẩm
SELECT p.id, p.name, COUNT(r.id) AS so_danh_gia, ROUND(AVG(r.rating), 1) AS diem_tb
FROM products p JOIN reviews r ON r.product_id = p.id AND r.status = 'VISIBLE'
GROUP BY p.id, p.name
ORDER BY so_danh_gia DESC, p.id;

-- 5.2 Phương thức vận chuyển và thanh toán đang bật
SELECT 'van_chuyen' AS loai, name AS ten, base_fee AS phi, status FROM shipping_methods
UNION ALL SELECT 'thanh_toan', CONCAT(code, ' - ', name), NULL, status FROM payment_methods;

-- 5.3 Cấu hình cửa hàng (phí ship, miễn phí ship, bảo trì...)
SELECT setting_key, setting_value FROM system_settings ORDER BY setting_key;

-- 5.4 Token đăng nhập đã hết hạn quá 1 ngày (server tự xóa 5 phút một lần). Thường là 0.
SELECT COUNT(*) AS token_het_han
FROM auth_tokens
WHERE expires_at < NOW() - INTERVAL 1 DAY;


-- =====================================================================
-- 6. SỬA DỮ LIỆU (đã comment; bỏ "-- " ở đầu dòng khi thật sự muốn chạy)
-- =====================================================================

-- 6.1 Tính lại tồn kho sản phẩm có biến thể khi câu 3.2 báo lệch
-- UPDATE products p
-- JOIN (SELECT product_id, SUM(CASE WHEN status = 'ACTIVE' THEN stock_quantity ELSE 0 END) AS total
--       FROM product_variants GROUP BY product_id) v ON v.product_id = p.id
-- SET p.stock_quantity = v.total;

-- 6.2 Bỏ domain khỏi đường dẫn ảnh upload cũ khi câu 3.5 có kết quả
-- UPDATE product_images SET image_url = SUBSTRING(image_url, LOCATE('/uploads/', image_url))
-- WHERE image_url LIKE 'http%/uploads/%';
-- UPDATE products SET thumbnail = SUBSTRING(thumbnail, LOCATE('/uploads/', thumbnail))
-- WHERE thumbnail LIKE 'http%/uploads/%';
-- UPDATE banners SET image_desktop = SUBSTRING(image_desktop, LOCATE('/uploads/', image_desktop))
-- WHERE image_desktop LIKE 'http%/uploads/%';
-- UPDATE banners SET image_mobile = SUBSTRING(image_mobile, LOCATE('/uploads/', image_mobile))
-- WHERE image_mobile LIKE 'http%/uploads/%';
