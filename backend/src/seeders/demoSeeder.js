// Seeder du lieu demo day du cho TV Studio (front-end/ + backend/).
//
//   npm run seed:demo            -> chay thu (dry run): chi in ra se xoa/them gi
//   npm run seed:demo -- --yes   -> XOA du lieu ban hang hien tai roi nap lai tu dau
//
// Nguon catalog: data/tv-studio-catalog.json, trich tu DB `do-an-greenapp` (bo du lieu ma
// front-end duoc thiet ke cho): 6 danh muc, 20 san pham, 40 anh, 56 bien the, 5 banner,
// cau hinh cua hang. Anh nam o front-end/public/images (duong dan /images/...).
// Tai khoan, dia chi, gio hang, don hang va danh gia ben duoi la du lieu MAU tu tao,
// phu du moi trang thai don de cac man hinh front-end deu co noi dung.
//
// Giu nguyen: roles (chi bo sung), users ngoai danh sach mau, coupons, audit_logs, notifications.
// Xoa va nap lai: danh muc, thuong hieu, san pham, anh, bien the, banner, phuong thuc van
// chuyen/thanh toan, gio hang, don hang, thanh toan, danh gia, dia chi cua tai khoan mau.
// Can tao CSDL bang database/schema.sql truoc.

const bcrypt = require("bcrypt");
const pool = require("../config/database");
const catalog = require("./data/tv-studio-catalog.json");
const { slugify } = require("../utils/slugify");
const { shippingFeeCents } = require("../utils/pricing");

const DEMO_PASSWORD = "Demo@123";
const CONFIRMED = process.argv.includes("--yes");

const ROLES = [
  ["CUSTOMER", "Khách hàng"],
  ["MANAGER", "Nhân viên quản lý"],
  ["ADMIN", "Quản trị viên"],
];

const ACCOUNTS = [
  {
    key: "admin",
    name: "Quản trị viên",
    email: "admin01@example.com",
    phone: "0900000004",
    role: "ADMIN",
  },
  {
    key: "manager",
    name: "Quản lý ",
    email: "manager01@example.com",
    phone: "0900000003",
    role: "MANAGER",
  },
  {
    key: "c1",
    name: "Nguyễn Minh Anh",
    email: "customer01@example.com",
    phone: "0900000001",
    role: "CUSTOMER",
  },
  {
    key: "c2",
    name: "Trần Gia Huy",
    email: "customer02@example.com",
    phone: "0900000002",
    role: "CUSTOMER",
  },
  {
    key: "c3",
    name: "Lê Thảo Vy",
    email: "customer03@example.com",
    phone: "0900000005",
    role: "CUSTOMER",
  },
];

// Dia chi tach du truong; front-end hien ghep lai thanh mot dong.
const ADDRESSES = {
  c1: [
    {
      recipient_name: "Nguyễn Minh Anh",
      recipient_phone: "0900000001",
      street_address: "12 Nguyễn Huệ",
      ward: "Phường Bến Nghé",
      district: "Quận 1",
      province: "TP. Hồ Chí Minh",
      is_default: true,
    },
    {
      recipient_name: "Nguyễn Minh Anh",
      recipient_phone: "0900000001",
      street_address: "45 Lê Văn Việt",
      ward: "Phường Hiệp Phú",
      district: "TP. Thủ Đức",
      province: "TP. Hồ Chí Minh",
      is_default: false,
      note: "Giao giờ hành chính",
    },
  ],
  c2: [
    {
      recipient_name: "Trần Gia Huy",
      recipient_phone: "0900000002",
      street_address: "88 Trần Duy Hưng",
      ward: "Phường Trung Hòa",
      district: "Quận Cầu Giấy",
      province: "Hà Nội",
      is_default: true,
    },
  ],
  c3: [
    {
      recipient_name: "Lê Thảo Vy",
      recipient_phone: "0900000005",
      street_address: "21 Bạch Đằng",
      ward: "Phường Hải Châu 1",
      district: "Quận Hải Châu",
      province: "Đà Nẵng",
      is_default: true,
    },
  ],
};

// Gio hang dang co de trang Gio hang / Thanh toan co san noi dung.
const CARTS = {
  c1: [
    { sku: "TEE-002", color: "Trắng", size: "M", quantity: 1 },
    { sku: "JEAN-010", color: "Xanh denim", size: "30", quantity: 1 },
  ],
};

// Don mau phu moi trang thai front-end: pending (2 loai), confirmed, preparing, shipping,
// delivered, completed, cancelled. days: so ngay truoc hien tai luc dat.
const ORDERS = [
  {
    user: "c1",
    days: 12,
    method: "COD",
    status: "COMPLETED",
    lines: [
      ["SHIRT-006", "Beige", "M", 1],
      ["CAP-019", "Đen", "Free Size", 1],
      ["JEAN-008", "Xanh denim", "30", 1],
    ],
  },
  {
    user: "c1",
    days: 9,
    method: "COD",
    status: "COMPLETED",
    note: "Gọi trước khi giao",
    lines: [
      ["TOTE-020", "Đen", "Free Size", 1],
      ["TEE-003", "Đen", "M", 1],
    ],
  },
  {
    user: "c1",
    days: 5,
    method: "COD",
    status: "CANCELLED",
    cancelReason: "Muốn thay đổi sản phẩm / size",
    lines: [["JOG-013", "Đen", "L", 1]],
  },
  {
    user: "c1",
    days: 2,
    method: "COD",
    status: "SHIPPING",
    address: 1,
    lines: [["HOOD-014", "Trắng", "L", 1]],
  },
  {
    user: "c1",
    days: 0,
    method: "COD",
    status: "PENDING_CONFIRMATION",
    lines: [["POLO-004", "Trắng", "M", 2]],
  },
  {
    user: "c1",
    days: 0,
    method: "SIMULATED",
    status: "PENDING_PAYMENT",
    lines: [["JACK-016", "Đen", "M", 1]],
  },
  {
    user: "c2",
    days: 15,
    method: "SIMULATED",
    status: "COMPLETED",
    lines: [
      ["JEAN-009", "Đen", "30", 1],
      ["TEE-001", "Trắng", "L", 2],
    ],
  },
  {
    user: "c2",
    days: 3,
    method: "COD",
    status: "DELIVERED",
    lines: [["SHORT-012", "Beige", "M", 1]],
  },
  {
    user: "c2",
    days: 1,
    method: "SIMULATED",
    status: "PROCESSING",
    lines: [["JACK-017", "Xanh denim", "M", 1]],
  },
  {
    user: "c2",
    days: 1,
    method: "COD",
    status: "CONFIRMED",
    lines: [["PANT-011", "Đen", "30", 1]],
  },
  {
    user: "c3",
    days: 20,
    method: "COD",
    status: "COMPLETED",
    lines: [
      ["HOOD-014", "Trắng", "M", 1],
      ["POLO-004", "Trắng", "L", 1],
    ],
  },
];

// Danh gia gan voi dong hang cua don COMPLETED (order: vi tri trong ORDERS).
const REVIEWS = [
  {
    order: 0,
    sku: "SHIRT-006",
    rating: 5,
    content: "Vải linen mát, mặc đi làm rất thoải mái. Form chuẩn size.",
  },
  {
    order: 0,
    sku: "CAP-019",
    rating: 5,
    content: "Nón đẹp, logo thêu chắc chắn, đội vừa đầu.",
  },
  {
    order: 0,
    sku: "JEAN-008",
    rating: 4,
    content: "Jeans lên form đẹp, màu xanh đúng hình. Hơi dài một chút.",
  },
  {
    order: 1,
    sku: "TEE-003",
    rating: 3,
    status: "HIDDEN",
    moderation: "Nội dung quảng cáo",
    content: "Áo ổn. Inbox mình để mua giá sỉ rẻ hơn nhé!!!",
  },
  {
    order: 6,
    sku: "JEAN-009",
    rating: 5,
    title: "Rất đáng tiền",
    content: "Màu đen không phai sau vài lần giặt, co giãn tốt.",
  },
  {
    order: 6,
    sku: "TEE-001",
    rating: 5,
    content: "Cotton dày dặn, form oversize mặc rất có dáng.",
  },
  {
    order: 10,
    sku: "HOOD-014",
    rating: 4,
    content: "Nỉ ấm, mũ rộng. Giao hàng nhanh.",
  },
];

// Duong di trang thai theo phuong thuc thanh toan (giong luong cua orderWorkflowService).
const FLOW = [
  "PENDING_CONFIRMATION",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPING",
  "DELIVERED",
  "COMPLETED",
];

const money = (vnd) => `${vnd}.00`;
const toVnd = (decimal) => Math.round(Number(decimal));
const addressLine = (a) =>
  [a.street_address, a.ward, a.district, a.province].filter(Boolean).join(", ");

// ---------------------------------------------------------------------------------------

const RESET_TABLES = [
  "review_images",
  "comments",
  "reviews",
  "coupon_usages",
  "payments",
  "order_status_histories",
  "order_items",
  "orders",
  "cart_items",
  "product_images",
  "product_variants",
  "products",
  "brands",
  "categories",
  "banners",
  "shipping_methods",
  "payment_methods",
];

const hasTable = async (db, table) => {
  const [rows] = await db.query(
    `SELECT COUNT(*) n FROM information_schema.tables
    WHERE table_schema = DATABASE() AND table_name = ?`,
    [table],
  );

  return Number(rows[0].n) > 0;
};

const checkCatalog = () => {
  for (const order of ORDERS) {
    for (const [sku, color, size] of order.lines) {
      const product = catalog.products.find((p) => p.sku === sku);

      if (
        !product?.variants.some((v) => v.color === color && v.size === size)
      ) {
        throw new Error(`Dữ liệu mẫu sai: không có ${sku} ${color}/${size}`);
      }
    }
  }
};

const dryRun = async (db) => {
  console.log("CHẠY THỬ — chưa thay đổi gì. Thêm --yes để thực hiện:\n");
  console.log("  npm run seed:demo -- --yes\n");
  console.log("Sẽ XÓA toàn bộ dữ liệu hiện có ở các bảng:");

  for (const table of RESET_TABLES) {
    const [rows] = await db.query(`SELECT COUNT(*) n FROM \`${table}\``);
    console.log(`  - ${table.padEnd(24)} ${rows[0].n} dòng`);
  }

  console.log("\nSẽ NẠP:");
  console.log(
    `  ${catalog.categories.length} danh mục, ${catalog.products.length} sản phẩm, ` +
      `${catalog.products.reduce((n, p) => n + p.images.length, 0)} ảnh, ` +
      `${catalog.products.reduce((n, p) => n + p.variants.length, 0)} biến thể, ` +
      `${catalog.banners.length} banner, ${Object.keys(catalog.settings).length} cài đặt`,
  );
  console.log(
    `  ${ACCOUNTS.length} tài khoản mẫu (mật khẩu ${DEMO_PASSWORD}), ${ORDERS.length} đơn hàng, ` +
      `${REVIEWS.length} đánh giá`,
  );
  console.log("\nTài khoản khác (không thuộc danh sách mẫu) được giữ nguyên.");
};

const reset = async (db) => {
  await db.query("SET FOREIGN_KEY_CHECKS = 0");

  try {
    // TRUNCATE dat lai AUTO_INCREMENT de id san pham la 1..20 nhu bo du lieu goc.
    for (const table of RESET_TABLES)
      await db.query(`TRUNCATE TABLE \`${table}\``);
  } finally {
    await db.query("SET FOREIGN_KEY_CHECKS = 1");
  }
};

const seedUsers = async (db) => {
  for (const [name, description] of ROLES) {
    await db.execute(
      `INSERT INTO roles (name, description) SELECT ?, ? FROM DUAL
      WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = ?)`,
      [name, description, name],
    );
  }

  const [roleRows] = await db.execute("SELECT id, name FROM roles");
  const roleIds = new Map(roleRows.map((r) => [r.name, r.id]));
  const hash = await bcrypt.hash(DEMO_PASSWORD, 12);
  const ids = {};

  for (const account of ACCOUNTS) {
    // So dien thoai la UNIQUE: neu tai khoan khac dang dung thi de trong.
    const [taken] = await db.execute(
      "SELECT id FROM users WHERE phone = ? AND email <> ?",
      [account.phone, account.email],
    );
    const phone = taken.length ? null : account.phone;

    await db.execute(
      `INSERT INTO users (role_id, full_name, email, phone, password_hash, status)
      VALUES (?, ?, ?, ?, ?, 'ACTIVE')
      ON DUPLICATE KEY UPDATE role_id = VALUES(role_id), full_name = VALUES(full_name),
        phone = VALUES(phone), password_hash = VALUES(password_hash), status = 'ACTIVE'`,
      [roleIds.get(account.role), account.name, account.email, phone, hash],
    );

    const [rows] = await db.execute("SELECT id FROM users WHERE email = ?", [
      account.email,
    ]);
    ids[account.key] = rows[0].id;
  }

  return ids;
};

const seedCatalog = async (db) => {
  const categoryIds = new Map();

  for (const c of catalog.categories) {
    const [result] = await db.execute(
      `INSERT INTO categories
      (name, slug, description, status, display_order) VALUES (?, ?, ?, ?, ?)`,
      [c.name, slugify(c.name, 150), c.description, c.status, c.display_order],
    );
    categoryIds.set(c.name, result.insertId);
  }

  const brandIds = new Map();

  for (const name of [
    ...new Set(catalog.products.map((p) => p.brand).filter(Boolean)),
  ]) {
    const [result] = await db.execute(
      "INSERT INTO brands (name, status) VALUES (?, 'ACTIVE')",
      [name],
    );
    brandIds.set(name, result.insertId);
  }

  const products = new Map(); // sku -> { id, name, price, variants: Map("mau/size" -> variant) }

  for (const p of catalog.products) {
    // Ton kho san pham = tong ton kho bien the (giong variantModel.syncProductStock).
    const stock = p.variants.length
      ? p.variants.reduce((n, v) => n + v.stock, 0)
      : p.stock;
    const sale = p.sale_price ?? p.price;
    const [result] = await db.execute(
      `INSERT INTO products (category_id, brand_id, sku, name,
      slug, short_description, description, original_price, sale_price, stock_quantity,
      thumbnail, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        categoryIds.get(p.category),
        brandIds.get(p.brand) ?? null,
        p.sku,
        p.name,
        slugify(p.name, 255),
        p.short_description,
        p.description,
        p.price,
        sale,
        stock,
        p.images[0] ?? null,
        p.status,
      ],
    );
    const id = result.insertId;

    for (const [index, url] of p.images.entries()) {
      await db.execute(
        `INSERT INTO product_images (product_id, image_url, is_primary, display_order)
        VALUES (?, ?, ?, ?)`,
        [id, url, index === 0, index],
      );
    }

    const variants = new Map();

    for (const v of p.variants) {
      const sku = `${p.sku}-${slugify(v.color, 20).toUpperCase()}-${slugify(v.size, 10).toUpperCase()}`;
      const [vr] = await db.execute(
        `INSERT INTO product_variants
        (product_id, sku, color, size, price_adjustment, stock_quantity, status)
        VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
        [id, sku, v.color, v.size, v.price_adjustment, v.stock],
      );
      variants.set(`${v.color}/${v.size}`, { id: vr.insertId, ...v });
    }

    products.set(p.sku, { id, name: p.name, unit: toVnd(sale), variants });
  }

  return products;
};

const seedStore = async (db) => {
  for (const [index, b] of catalog.banners.entries()) {
    await db.execute(
      `INSERT INTO banners (title, subtitle, badge_text, badge_color, button_text,
      link_url, text_position, text_theme, image_desktop, image_mobile, is_active, display_order)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.title,
        b.subtitle,
        b.badge_text,
        b.badge_color,
        b.button_text,
        b.link_url,
        b.text_position,
        b.text_theme,
        b.image_desktop,
        b.image_mobile,
        b.is_active,
        index,
      ],
    );
  }

  for (const [key, value] of Object.entries(catalog.settings)) {
    await db.execute(
      `INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?)
      ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, value],
    );
  }

  // Phi ship thuc te tinh theo utils/pricing.js; base_fee chi de hien thi.
  const [ship] =
    await db.execute(`INSERT INTO shipping_methods (name, description, base_fee,
    estimated_days, status) VALUES ('Giao hàng tiêu chuẩn',
    'Miễn phí cho đơn từ 500.000đ, dưới mức đó 30.000đ', '30000.00', 3, 'ACTIVE')`);
  const methods = {};

  for (const [code, name] of [
    ["COD", "Thanh toán khi nhận hàng"],
    ["SIMULATED", "Thanh toán online (mô phỏng)"],
  ]) {
    const [result] = await db.execute(
      `INSERT INTO payment_methods (code, name, status)
      VALUES (?, ?, 'ACTIVE')`,
      [code, name],
    );
    methods[code] = result.insertId;
  }

  return { shippingId: ship.insertId, methods };
};

const seedCustomers = async (db, users, products) => {
  const addresses = {};

  await db.query("DELETE FROM addresses WHERE user_id IN (?)", [
    Object.values(users),
  ]);

  for (const [key, list] of Object.entries(ADDRESSES)) {
    addresses[key] = list;

    for (const a of list) {
      await db.execute(
        `INSERT INTO addresses (user_id, recipient_name, recipient_phone, province,
        district, ward, street_address, note, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          users[key],
          a.recipient_name,
          a.recipient_phone,
          a.province,
          a.district,
          a.ward,
          a.street_address,
          a.note ?? null,
          a.is_default,
        ],
      );
    }
  }

  for (const [key, lines] of Object.entries(CARTS)) {
    await db.execute(
      `INSERT INTO carts (user_id) VALUES (?)
      ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
      [users[key]],
    );
    const [[cart]] = await db.execute(
      "SELECT id FROM carts WHERE user_id = ?",
      [users[key]],
    );

    for (const line of lines) {
      const product = products.get(line.sku);
      const variant = product.variants.get(`${line.color}/${line.size}`);
      await db.execute(
        `INSERT INTO cart_items (cart_id, product_id, variant_id, quantity)
        VALUES (?, ?, ?, ?)`,
        [cart.id, product.id, variant.id, line.quantity],
      );
    }
  }

  return addresses;
};

const seedOrders = async (db, users, products, store, addresses) => {
  const now = Date.now();
  const orderItems = []; // theo vi tri ORDERS: [{ id, sku }]
  let completedAt = [];

  for (const [index, o] of ORDERS.entries()) {
    const address = addresses[o.user][o.address ?? 0];
    const lines = o.lines.map(([sku, color, size, quantity]) => {
      const product = products.get(sku);
      const variant = product.variants.get(`${color}/${size}`);
      const unit = product.unit + toVnd(variant.price_adjustment);

      return {
        sku,
        product,
        variant,
        quantity,
        unit,
        total: unit * quantity,
        label: `${variant.color} / ${variant.size}`,
      };
    });
    const subtotal = lines.reduce((n, l) => n + l.total, 0);
    const fee = Number(shippingFeeCents(BigInt(subtotal) * 100n) / 100n);

    // Moc thoi gian: dat luc (now - days, 9h sang + index de khong trung), moi buoc +6 gio.
    // Don cho thanh toan: dat 5 phut truoc, de server khong tu huy ngay (PAYMENT_TIMEOUT_MINUTES).
    const created =
      o.status === "PENDING_PAYMENT"
        ? new Date(now - 5 * 60000)
        : new Date(now - o.days * 86400000 - (ORDERS.length - index) * 600000);
    const at = (step) =>
      new Date(Math.min(created.getTime() + step * 6 * 3600000, now - 60000));

    // Chuoi trang thai da di qua.
    const path = [];

    if (o.method === "SIMULATED") path.push("PENDING_PAYMENT");
    if (o.status === "CANCELLED")
      path.push("PENDING_CONFIRMATION", "CANCELLED");
    else if (o.status !== "PENDING_PAYMENT")
      path.push(...FLOW.slice(0, FLOW.indexOf(o.status) + 1));

    const paidOnline =
      o.method === "SIMULATED" && o.status !== "PENDING_PAYMENT";
    const paidCod =
      o.method === "COD" && ["DELIVERED", "COMPLETED"].includes(o.status);
    const paymentStatus = paidOnline || paidCod ? "PAID" : "UNPAID";
    const code = `ORD-DEMO-${String(index + 1).padStart(4, "0")}`;

    const [result] = await db.execute(
      `INSERT INTO orders (order_code, user_id, recipient_name,
      recipient_phone, shipping_address, shipping_method_id, subtotal, shipping_fee,
      discount_amount, total_amount, payment_method_id, payment_status, order_status, note,
      cancel_reason, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code,
        users[o.user],
        address.recipient_name,
        address.recipient_phone,
        addressLine(address),
        store.shippingId,
        money(subtotal),
        money(fee),
        money(subtotal + fee),
        store.methods[o.method],
        paymentStatus,
        o.status,
        o.note ?? null,
        o.cancelReason ?? null,
        created,
        at(path.length - 1),
      ],
    );
    const orderId = result.insertId;

    const items = [];

    for (const l of lines) {
      const [item] = await db.execute(
        `INSERT INTO order_items (order_id, product_id, variant_id,
        product_name, variant_label, unit_price, quantity, total_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          l.product.id,
          l.variant.id,
          l.product.name,
          l.label,
          money(l.unit),
          l.quantity,
          money(l.total),
        ],
      );
      items.push({ id: item.insertId, sku: l.sku });
    }

    orderItems.push(items);

    // Lich su trang thai: khach tao/huy/thanh toan, Manager xu ly cac buoc con lai.
    for (const [step, status] of path.entries()) {
      const byCustomer =
        step === 0 ||
        status === "CANCELLED" ||
        (status === "PENDING_CONFIRMATION" && path[0] === "PENDING_PAYMENT");
      const note =
        step === 0
          ? "Customer tạo đơn"
          : status === "CANCELLED"
            ? o.cancelReason
            : byCustomer
              ? "Thanh toán mô phỏng thành công"
              : "Manager cập nhật đơn";

      await db.execute(
        `INSERT INTO order_status_histories (order_id, old_status, new_status,
        changed_by, note, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          step === 0 ? null : path[step - 1],
          status,
          byCustomer ? users[o.user] : users.manager,
          note,
          at(step),
        ],
      );
    }

    // Giao dich thanh toan da thanh cong.
    if (paidOnline) {
      await db.execute(
        `INSERT INTO payments (order_id, payment_method_id, transaction_code, amount,
        status, paid_at, created_at) VALUES (?, ?, ?, ?, 'SUCCESS', ?, ?)`,
        [
          orderId,
          store.methods.SIMULATED,
          `SIM-DEMO-${orderId}`,
          money(subtotal + fee),
          at(1),
          at(1),
        ],
      );
    }

    if (paidCod) {
      const delivered = at(path.indexOf("DELIVERED"));
      await db.execute(
        `INSERT INTO payments (order_id, payment_method_id, transaction_code, amount,
        status, paid_at, created_at) VALUES (?, ?, ?, ?, 'SUCCESS', ?, ?)`,
        [
          orderId,
          store.methods.COD,
          `COD-${orderId}`,
          money(subtotal + fee),
          delivered,
          delivered,
        ],
      );
    }

    if (o.status === "COMPLETED") completedAt[index] = at(path.length - 1);
  }

  for (const r of REVIEWS) {
    const item = orderItems[r.order].find((i) => i.sku === r.sku);
    const created = new Date(completedAt[r.order].getTime() + 86400000);
    const when = new Date(Math.min(created.getTime(), now - 60000));

    await db.execute(
      `INSERT INTO reviews (user_id, product_id, order_item_id, rating, title,
      content, status, moderation_reason, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        users[ORDERS[r.order].user],
        products.get(r.sku).id,
        item.id,
        r.rating,
        r.title ?? null,
        r.content,
        r.status ?? "VISIBLE",
        r.moderation ?? null,
        when,
        when,
      ],
    );
  }
};

const summary = async (db) => {
  const [rows] = await db.query(`SELECT
    (SELECT COUNT(*) FROM categories) categories, (SELECT COUNT(*) FROM products) products,
    (SELECT COUNT(*) FROM product_images) images, (SELECT COUNT(*) FROM product_variants) variants,
    (SELECT COUNT(*) FROM banners) banners, (SELECT COUNT(*) FROM orders) orders,
    (SELECT COUNT(*) FROM reviews) reviews, (SELECT COUNT(*) FROM addresses) addresses`);
  const [statuses] = await db.query(`SELECT order_status, COUNT(*) n FROM orders
    GROUP BY order_status ORDER BY order_status`);

  console.log("\nĐã nạp:", rows[0]);
  console.log(
    "Đơn theo trạng thái:",
    statuses.map((s) => `${s.order_status}=${s.n}`).join(", "),
  );
  console.log(`\nTài khoản (mật khẩu ${DEMO_PASSWORD}):`);
  ACCOUNTS.forEach((a) => console.log(`  ${a.role.padEnd(8)} ${a.email}`));
};

const run = async () => {
  let db;

  try {
    if (process.env.NODE_ENV === "production")
      throw new Error("Không chạy dữ liệu demo trên production");

    checkCatalog();
    db = await pool.getConnection();

    for (const table of ["product_variants", "banners"]) {
      if (!(await hasTable(db, table)))
        throw new Error(
          `Thiếu bảng ${table}: chạy database/schema.sql trước`,
        );
    }

    if (!CONFIRMED) {
      await dryRun(db);
      return;
    }

    await reset(db);
    await db.beginTransaction();

    const users = await seedUsers(db);
    const products = await seedCatalog(db);
    const store = await seedStore(db);
    const addresses = await seedCustomers(db, users, products);
    await seedOrders(db, users, products, store, addresses);

    await db.commit();
    await summary(db);
    console.log(
      "\nXong. Mở front-end để xem; ảnh nằm ở front-end/public/images.",
    );
  } catch (error) {
    if (db) await db.rollback().catch(() => {});
    console.error("Seed thất bại:", error.message);
    if (CONFIRMED)
      console.error(
        "Các bảng dữ liệu có thể đang trống: sửa lỗi rồi chạy lại lệnh.",
      );
    process.exitCode = 1;
  } finally {
    if (db) db.release();
    await pool.end();
  }
};

run();
