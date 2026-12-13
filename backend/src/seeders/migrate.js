const pool = require("../config/database");

// Chi can cho CSDL tao tu schema.sql CU (truoc khi gop product_variants vao schema).
// CSDL moi tao tu database/schema.sql da du 26 bang, chay lenh nay se bo qua het.
// Chay migration tu kiem tra: buoc nao da co thi bo qua, nen chay lai an toan.
// DDL cua MySQL tu commit nen moi buoc doc lap; loi giua chung thi sua roi chay lai.

const exists = async (sql, params) => {
  const [rows] = await pool.query(sql, params);

  return Number(rows[0].n) > 0;
};

const hasTable = (table) => exists(`SELECT COUNT(*) n FROM information_schema.tables
  WHERE table_schema = DATABASE() AND table_name = ?`, [table]);

const hasColumn = (table, column) => exists(`SELECT COUNT(*) n FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`, [table, column]);

const hasIndex = (table, index) => exists(`SELECT COUNT(*) n FROM information_schema.statistics
  WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?`, [table, index]);

const steps = [
  ["Tạo bảng product_variants", async () => !await hasTable("product_variants"), `
    CREATE TABLE product_variants (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      sku VARCHAR(60) NULL UNIQUE,
      color VARCHAR(50) NOT NULL,
      size VARCHAR(20) NOT NULL,
      price_adjustment DECIMAL(15,2) NOT NULL DEFAULT 0,
      stock_quantity INT NOT NULL DEFAULT 0,
      status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uq_variant (product_id, color, size),
      FOREIGN KEY (product_id) REFERENCES products(id),
      CONSTRAINT chk_variants_1 CHECK (price_adjustment >= 0),
      CONSTRAINT chk_variants_2 CHECK (stock_quantity >= 0)
    ) ENGINE=InnoDB`],
  ["Thêm cart_items.variant_id", async () => !await hasColumn("cart_items", "variant_id"), `
    ALTER TABLE cart_items
      ADD COLUMN variant_id INT NULL AFTER product_id,
      ADD COLUMN variant_key INT AS (IFNULL(variant_id, 0)) STORED,
      ADD CONSTRAINT fk_cart_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id)`],
  ["Thêm khóa duy nhất (cart_id, product_id, variant_key)",
    async () => !await hasIndex("cart_items", "uq_cart_item_variant"),
    "ALTER TABLE cart_items ADD UNIQUE KEY uq_cart_item_variant (cart_id, product_id, variant_key)"],
  ["Bỏ khóa cũ uq_cart_item", async () => hasIndex("cart_items", "uq_cart_item"),
    "ALTER TABLE cart_items DROP INDEX uq_cart_item"],
  ["Thêm order_items.variant_id, variant_label", async () => !await hasColumn("order_items", "variant_id"), `
    ALTER TABLE order_items
      ADD COLUMN variant_id INT NULL AFTER product_id,
      ADD COLUMN variant_label VARCHAR(100) NULL AFTER product_name,
      ADD CONSTRAINT fk_order_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id)`],
  // Banner trang chu (front-end: ManageBanners, HeroSlider).
  ["Tạo bảng banners", async () => !await hasTable("banners"), `
    CREATE TABLE banners (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(120) NOT NULL,
      subtitle VARCHAR(200) NULL,
      badge_text VARCHAR(40) NULL,
      badge_color VARCHAR(7) NULL,
      button_text VARCHAR(30) NULL,
      link_url VARCHAR(500) NOT NULL,
      text_position ENUM('left', 'center', 'right') NOT NULL DEFAULT 'left',
      text_theme ENUM('light', 'dark') NOT NULL DEFAULT 'light',
      image_desktop VARCHAR(500) NOT NULL,
      image_mobile VARCHAR(500) NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      starts_at DATETIME NULL,
      ends_at DATETIME NULL,
      display_order INT NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_banners_order (display_order, id)
    ) ENGINE=InnoDB`],
  // Token dang nhap: refresh token, token dat lai mat khau, access token da thu hoi (logout).
  ["Tạo bảng auth_tokens", async () => !await hasTable("auth_tokens"), `
    CREATE TABLE auth_tokens (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      kind ENUM('REFRESH', 'RESET', 'REVOKED') NOT NULL,
      token_hash CHAR(64) NOT NULL UNIQUE,
      expires_at DATETIME NOT NULL,
      used_at DATETIME NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY idx_auth_tokens_user (user_id, kind),
      KEY idx_auth_tokens_exp (expires_at),
      FOREIGN KEY (user_id) REFERENCES users(id)
    ) ENGINE=InnoDB`],
  // Yeu cau huy don (don da xac nhan): Customer gui, Manager duyet hoac tu choi.
  ["Thêm orders.cancel_request_*", async () => !await hasColumn("orders", "cancel_request_status"), `
    ALTER TABLE orders
      ADD COLUMN cancel_request_status ENUM('PENDING', 'APPROVED', 'REJECTED') NULL AFTER cancel_reason,
      ADD COLUMN cancel_request_reason TEXT NULL AFTER cancel_request_status,
      ADD COLUMN cancel_requested_at DATETIME NULL AFTER cancel_request_reason`]
];

const migrate = async () => {
  try {
    for (const [label, needed, sql] of steps) {
      if (await needed()) {
        await pool.query(sql);
        console.log(`OK    ${label}`);
      } else {
        console.log(`BỎ QUA ${label} (đã có)`);
      }
    }

    console.log("Migration hoàn tất.");
  } catch (error) {
    console.error("Migration thất bại:", error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

migrate();
