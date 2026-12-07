// Goc URL de tao link anh upload, vd "http://localhost:3000".
// PUBLIC_API_ORIGIN thieu giao thuc (vd "localhost:3000") thi tu them giao thuc cua request,
// tranh tao link sai ma front-end khong mo duoc.
const publicOrigin = (req) => {
  const configured = (process.env.PUBLIC_API_ORIGIN || "").trim();
  const value = configured || `${req.protocol}://${req.get("host")}`;
  const withProtocol = /^https?:\/\//i.test(value) ? value : `${req.protocol}://${value}`;

  return withProtocol.replace(/\/+$/, "");
};

module.exports = publicOrigin;
