const mysql = require("mysql2/promise");
require("dotenv").config();

// MySQL tren cloud (Aiven, TiDB, Railway...) thuong bat buoc SSL: dat DB_SSL=true.
// DB_SSL_CA: noi dung chung chi CA (PEM) neu nha cung cap yeu cau; bo trong = dung CA he thong.
const ssl = process.env.DB_SSL === "true"
  ? { rejectUnauthorized: true,
    ...(process.env.DB_SSL_CA ? { ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n") } : {}) }
  : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl,
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
  queueLimit: 0,
});

module.exports = pool;
