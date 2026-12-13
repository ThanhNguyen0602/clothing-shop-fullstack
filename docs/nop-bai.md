# Danh mục nộp đồ án (Buổi 20)

Đối chiếu sản phẩm đầu ra của Buổi 19–20 trong kế hoạch 20 buổi và bảng phân công Thanh – Vinh – Hiếu.

## Sản phẩm nộp

| Yêu cầu trong kế hoạch | Ở đâu trong repo | Ghi chú |
| --- | --- | --- |
| Source code trên GitHub | https://github.com/ThanhNguyen0602/clothing-shop-fullstack (nhánh `main` sau khi merge) | Monorepo `backend/` + `front-end/` |
| SQL script (`schema.sql`) | `backend/database/schema.sql` | Một file tạo đủ 26 bảng và 3 vai trò; chạy lại an toàn; MySQL 8 và MariaDB (XAMPP) |
| SQL đầy đủ có dữ liệu demo | `schema.sql` + `npm run seed:demo -- --yes`; câu kiểm tra ở `backend/database/kiem-tra.sql` | Dữ liệu demo nạp bằng seeder (luôn khớp code). Hội đồng cần một file SQL có sẵn dữ liệu: sau khi seed chạy `mysqldump -u root -p --databases clothing_shop_db > clothing_shop_full.sql` |
| API documentation | `docs/api-documentation.md` | Endpoint, quyền, body, mã lỗi |
| Postman Collection | `docs/postman/clothing-shop.postman_collection.json` | 66 request, chạy thư mục "00. Đăng nhập" trước |
| Thiết kế CSDL | `docs/database-design.md` | Sơ đồ ER, khóa ngoại, ràng buộc |
| README hướng dẫn cài đặt | `README.md` | Cách chạy, tài khoản mẫu, trạng thái từng buổi |
| Kiểm thử | `docs/test-checklist.md`, `npm test` (gốc) | 123 ca API + 8 test front-end + checklist giao diện |
| Tài khoản và dữ liệu demo | `npm run seed:demo -- --yes` | 6 danh mục (Áo thun & Polo, Quần jeans, Hoodie & Áo khoác...), 20 sản phẩm có ảnh, 11 đơn phủ đủ trạng thái |
| URL deployment | Không áp dụng | Nhóm chọn demo trên máy (MySQL Workbench hoặc XAMPP), xem `docs/demo-local.md`; hướng dẫn deploy cloud để tham khảo ở `docs/deployment.md` |
| Video demo (nếu hội đồng yêu cầu) | Quay theo kịch bản ở `docs/demo-local.md` | Có video ghi tự động (Playwright, khoảng 2 phút) các luồng khách hàng, Manager, Admin để tham khảo; không lưu trong repo vì dung lượng |

## Tài khoản demo

Mật khẩu chung `Demo@123`.

| Vai trò | Email |
| --- | --- |
| Admin | `admin01@example.com` |
| Manager | `manager01@example.com` |
| Customer | `customer01@example.com`, `customer02@example.com`, `customer03@example.com` |

## Kiểm tra lần cuối trước khi nộp

Chạy ở thư mục gốc, khi MySQL và back-end đang chạy và vừa `seed:demo`:

```bash
npm test        # 123 ca API + test front-end
npm run lint    # ESLint front-end: 0 lỗi, 0 cảnh báo
npm run build   # build front-end
```

- [ ] Nạp lại dữ liệu sạch: `npm run seed:demo -- --yes` (tại `backend/`), vì `npm test` tạo thêm tài khoản và đơn thử.
- [ ] Đăng nhập đủ 3 vai trò bằng tài khoản ở trên.
- [ ] Mở trang chủ, danh sách sản phẩm, giỏ hàng ở bề ngang điện thoại và máy tính bảng (đã kiểm tra 390px, 768px: không tràn ngang).
- [ ] Merge Pull Request vào `main`, kiểm tra `.env` không nằm trong repo.

## Phân công demo

| Người | Phần demo |
| --- | --- |
| Thanh | Kiến trúc, Git/PR, demo kỹ thuật (Postman, SQL), Manager: sản phẩm, danh mục, dashboard |
| Vinh | Khách hàng mua quần áo, checkout COD và thanh toán mô phỏng, Manager xử lý đơn |
| Hiếu | Đăng ký/đăng nhập, hồ sơ, đánh giá sản phẩm, Admin: người dùng, vai trò, cấu hình |
