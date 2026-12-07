const pool = require("../config/database");

// Che do bao tri (Admin bat trong Cai dat: maintenance_mode = "true").
// Khi bat: khach van xem duoc san pham, nhung khong dang ky, sua gio hang hay dat hang duoc.
// Doc lai cai dat moi 10 giay de khong hoi CSDL o moi request.
let cache = { on: false, message: "", at: 0 };

const read = async () => {
  if (Date.now() - cache.at < 10000) return cache;

  const [rows] = await pool.execute(`SELECT setting_key, setting_value FROM system_settings
    WHERE setting_key IN ('maintenance_mode', 'maintenance_message')`);
  const value = Object.fromEntries(rows.map((row) => [row.setting_key, row.setting_value]));

  cache = { on: value.maintenance_mode === "true", message: value.maintenance_message || "",
    at: Date.now() };

  return cache;
};

const resetMaintenanceCache = () => { cache = { ...cache, at: 0 }; };

const maintenance = async (req, res, next) => {
  // Huy don van cho phep de khach khong bi ket don khi cua hang bao tri.
  if (req.method === "GET" || req.path.endsWith("/cancel")) return next();

  try {
    const state = await read();

    if (!state.on) return next();

    return res.status(503).json({ success: false,
      message: state.message || "Cửa hàng đang bảo trì, vui lòng quay lại sau" });
  } catch (error) { return next(error); }
};

module.exports = { maintenance, resetMaintenanceCache };
