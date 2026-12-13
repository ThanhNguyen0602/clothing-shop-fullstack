// Tao "LIMIT n OFFSET m" voi so nguyen da kiem tra.
// Khong dung "LIMIT ? OFFSET ?" vi prepared statement cua MySQL 8 va TiDB xu ly kieu tham so
// LIMIT khac nhau (TiDB bao "Incorrect arguments to LIMIT" khi truyen chuoi).
// Gia tri duoc ep ve so nguyen khong am nen chen thang vao SQL van an toan.
const toSafeInt = (value, name) => {
  const number = Number(value);

  if (!Number.isSafeInteger(number) || number < 0) {
    throw Object.assign(new Error(`Tham số ${name} không hợp lệ`), { statusCode: 400 });
  }

  return number;
};

const limitClause = (limit, offset = 0) =>
  `LIMIT ${toSafeInt(limit, "limit")} OFFSET ${toSafeInt(offset, "offset")}`;

module.exports = limitClause;
