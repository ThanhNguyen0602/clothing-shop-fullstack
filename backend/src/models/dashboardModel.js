const { orderStatus } = require("../utils/presenters");

const one = async (db, sql, params = []) => {
  const [rows] = await db.execute(sql, params);

  return rows[0];
};

const stats = async (db, lowStock) => {
  const orders = await one(db, `SELECT COUNT(*) AS total,
    COALESCE(SUM(CASE WHEN order_status = 'COMPLETED' THEN total_amount ELSE 0 END), 0) AS revenue
    FROM orders`);
  const products = await one(db, `SELECT COUNT(*) AS total,
    COALESCE(SUM(CASE WHEN status = 'ACTIVE' AND stock_quantity BETWEEN 1 AND ? THEN 1 ELSE 0 END), 0) AS low
    FROM products WHERE status <> 'DISCONTINUED'`, [lowStock]);
  const customers = await one(db, `SELECT COUNT(*) AS total FROM users u
    JOIN roles r ON r.id = u.role_id WHERE r.name = 'CUSTOMER'`);
  const [statuses] = await db.execute(`SELECT order_status, COUNT(*) AS total
    FROM orders GROUP BY order_status ORDER BY total DESC`);
  const [topProducts] = await db.execute(`SELECT oi.product_id, oi.product_name,
    SUM(oi.quantity) AS sold, SUM(oi.total_price) AS revenue
    FROM order_items oi JOIN orders o ON o.id = oi.order_id
    WHERE o.order_status = 'COMPLETED'
    GROUP BY oi.product_id, oi.product_name ORDER BY sold DESC, oi.product_id LIMIT 5`);
  const [lowStockItems] = await db.execute(`SELECT id, sku, name, stock_quantity
    FROM products WHERE status = 'ACTIVE' AND stock_quantity BETWEEN 1 AND ?
    ORDER BY stock_quantity, id LIMIT 10`, [lowStock]);
  const [outOfStockItems] = await db.execute(`SELECT id, sku, name, stock_quantity
    FROM products WHERE status = 'ACTIVE' AND stock_quantity <= 0
    ORDER BY updated_at DESC, id LIMIT 20`);
  // Bien the ACTIVE cua san pham het hang, de form "Nhap kho" chon dung bien the can nhap.
  const outIds = outOfStockItems.map((item) => item.id);
  const [outVariants] = outIds.length ? await db.query(`SELECT id, product_id, sku, color, size,
    stock_quantity, status FROM product_variants WHERE product_id IN (?)
    ORDER BY product_id, color, id`, [outIds]) : [[]];
  const sold = await one(db, `SELECT COALESCE(SUM(oi.quantity), 0) AS total
    FROM order_items oi JOIN orders o ON o.id = oi.order_id
    WHERE o.order_status = 'COMPLETED'`);

  // Front-end gop theo trang thai cua no (2 trang thai "cho" cua CSDL = "pending").
  const grouped = new Map();

  for (const row of statuses) {
    const key = orderStatus(row.order_status);
    grouped.set(key, (grouped.get(key) || 0) + Number(row.total));
  }

  const top = topProducts.map((row) => ({ ...row, sold: Number(row.sold) }));

  return {
    total_orders: Number(orders.total), revenue: orders.revenue,
    total_products: Number(products.total), low_stock: Number(products.low),
    total_customers: Number(customers.total), low_stock_threshold: lowStock,
    statuses: [...grouped].map(([status, total]) => ({ status, total }))
      .sort((a, b) => b.total - a.total),
    order_statuses: statuses.map((row) => ({ order_status: row.order_status,
      total: Number(row.total) })),
    topProducts: top,
    top_products: top,
    low_stock_items: lowStockItems,
    out_of_stock: outOfStockItems.length,
    out_of_stock_items: outOfStockItems.map((item) => {
      const own = outVariants.filter((v) => v.product_id === item.id);

      return { ...item, has_variants: own.length > 0,
        variants: own.filter((v) => v.status === "ACTIVE")
          .map(({ id, sku, color, size, stock_quantity }) => ({ id, sku, color, size, stock_quantity })) };
    }),
    products_sold: Number(sold.total)
  };
};

// Doanh thu theo ky (don COMPLETED, tinh theo ngay dat hang).
// day: 30 ngay gan nhat, month: 12 thang gan nhat, year: tat ca cac nam.
const PERIODS = Object.freeze({
  day: { format: "%Y-%m-%d", since: "DATE_SUB(CURDATE(), INTERVAL 29 DAY)" },
  month: { format: "%Y-%m", since: "DATE_FORMAT(DATE_SUB(CURDATE(), INTERVAL 11 MONTH), '%Y-%m-01')" },
  year: { format: "%Y", since: null }
});

const revenueSeries = async (db, period) => {
  const { format, since } = PERIODS[period];
  // format/since lay tu bang PERIODS co dinh o tren, khong lay tu request.
  const [rows] = await db.execute(`SELECT DATE_FORMAT(created_at, '${format}') AS period,
    COUNT(*) AS orders, COALESCE(SUM(total_amount), 0) AS revenue
    FROM orders WHERE order_status = 'COMPLETED'
    ${since ? `AND created_at >= ${since}` : ""}
    GROUP BY period ORDER BY period`);

  return rows.map((row) => ({ period: row.period, orders: Number(row.orders), revenue: row.revenue }));
};

module.exports = { stats, revenueSeries, PERIODS };
