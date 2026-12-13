// Kiem thu API tu dau den cuoi (Buoi 18). Yeu cau: server dang chay va da `npm run seed:demo -- --yes`.
// Chay: npm run test:api   (doi dia chi: API_URL=http://host:3000/api npm run test:api)
const B = process.env.API_URL || "http://localhost:3000/api";
const results = [];
const req = async (method, path, { token, body } = {}) => {
  const r = await fetch(B + path, { method, headers: { "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch {}
  return { s: r.status, j };
};
const check = async (group, name, method, path, opts, expect) => {
  const r = await req(method, path, opts);
  const ok = Array.isArray(expect) ? expect.includes(r.s) : r.s === expect;
  results.push({ group, name, method, path, status: r.s, expect, ok, msg: ok ? "" : JSON.stringify(r.j)?.slice(0, 200) });
  return r;
};
const login = async (email) => (await req("POST", "/auth/login", { body: { email, password: "Demo@123" } }));

const run = async () => {
  await check("B1", "health", "GET", "/health", {}, 200);
  const l = await login("customer01@example.com");
  const tok = (x) => x.j?.data?.token || x.j?.data?.accessToken || x.j?.data?.access_token || x.j?.token;
  const C = tok(l), M = tok(await login("manager01@example.com")), A = tok(await login("admin01@example.com"));
  // B3
  const em = `test${Date.now()}@example.com`;
  await check("B3", "register", "POST", "/auth/register", { body: { full_name: "Test User", email: em, phone: "09" + String(Date.now()).slice(-8), password: "Test@1234" } }, 201);
  await check("B3", "register dup email", "POST", "/auth/register", { body: { full_name: "Test User", email: em, phone: "0987654321", password: "Test@1234" } }, [400, 409]);
  await check("B3", "login sai mk", "POST", "/auth/login", { body: { email: em, password: "wrong123" } }, 401);
  await check("B3", "GET users/me", "GET", "/users/me", { token: C }, 200);
  await check("B3", "GET users/me no token", "GET", "/users/me", {}, 401);
  await check("B3", "PUT users/me", "PUT", "/users/me", { token: C, body: { full_name: "Khách Một" } }, 200);
  await check("B3", "customer vào admin", "GET", "/admin/users", { token: C }, 403);
  await check("B3", "manager vào admin", "GET", "/admin/users", { token: M }, 403);
  // B4
  const cats = await check("B4", "GET categories", "GET", "/categories", {}, 200);
  const newCat = await check("B4", "POST category (manager)", "POST", "/categories", { token: M, body: { name: "Danh mục test " + Date.now() } }, 201);
  const catId = newCat.j?.data?.id;
  if (catId) {
    await check("B4", "PUT category", "PUT", `/categories/${catId}`, { token: M, body: { name: "Danh mục test sửa " + Date.now() } }, 200);
    await check("B4", "DELETE category", "DELETE", `/categories/${catId}`, { token: M }, [200, 204]);
  }
  await check("B4", "POST category (customer)", "POST", "/categories", { token: C, body: { name: "x" } }, 403);
  const prods = await check("B4", "GET products", "GET", "/products", {}, 200);
  const list = prods.j?.data?.items || prods.j?.data?.products || prods.j?.data || [];
  const p0 = Array.isArray(list) ? list[0] : null;
  await check("B4", "GET product/:id", "GET", `/products/${p0?.id}`, {}, 200);
  await check("B4", "GET product/999999", "GET", `/products/999999`, {}, 404);
  // B5
  for (const q of ["search=ao", "category=1", "minPrice=100000&maxPrice=500000", "sort=price_asc", "sort=price_desc", "sort=newest", "sort=best_selling", "page=1&limit=5", "brand=1", "minPrice=500000&maxPrice=100"])
    await check("B5", q, "GET", `/products?${q}`, {}, q.startsWith("minPrice=500000") ? [400, 200] : 200);
  await check("B5", "brands", "GET", "/brands", {}, 200);
  // B6 cart + order
  const detail = await req("GET", `/products/${p0?.id}`);
  const variants = detail.j?.data?.variants || [];
  const v = variants.find((x) => (x.stock ?? x.stock_quantity ?? 1) > 0);
  await check("B6", "GET cart", "GET", "/cart", { token: C }, 200);
  await req("DELETE", "/cart", { token: C });
  const add = await check("B6", "POST cart", "POST", "/cart", { token: C, body: { product_id: p0?.id, quantity: 1, ...(v ? { variant_id: v.id } : {}) } }, [200, 201]);
  const cart = await req("GET", "/cart", { token: C });
  const items = Array.isArray(cart.j?.data) ? cart.j.data : (cart.j?.data?.items || []);
  if (items[0]) await check("B6", "PUT cart/:id", "PUT", `/cart/${items[0].id}`, { token: C, body: { quantity: 2 } }, 200);
  await check("B6", "POST cart quá tồn kho", "POST", "/cart", { token: C, body: { product_id: p0?.id, quantity: 999999, ...(v ? { variant_id: v.id } : {}) } }, [400, 409]);
  await check("B6", "checkout options", "GET", "/checkout/options", { token: C }, 200);
  const before = (await req("GET", `/products/${p0?.id}`)).j?.data;
  const order = await check("B6", "POST orders COD", "POST", "/orders", { token: C, body: { receiver_name: "Khách Một", receiver_phone: "0912345678", shipping_address: "1 Lê Lợi, Q1, HCM", payment_method: "cod" } }, 201);
  const oid = order.j?.data?.id || order.j?.data?.order?.id;
  const after = (await req("GET", `/products/${p0?.id}`)).j?.data;
  const stockOf = (d) => v ? (d?.variants || []).find((x) => x.id === v.id)?.stock ?? (d?.variants || []).find((x) => x.id === v.id)?.stock_quantity : d?.stock ?? d?.stock_quantity;
  results.push({ group: "B6", name: `trừ kho: ${stockOf(before)} -> ${stockOf(after)} (đặt 2)`, ok: stockOf(before) - stockOf(after) === 2 });
  await check("B6", "my-orders", "GET", "/orders/my-orders", { token: C }, 200);
  await check("B6", "orders/:id", "GET", `/orders/${oid}`, { token: C }, 200);
  const C2 = tok(await login("customer02@example.com"));
  await check("B6", "xem đơn người khác", "GET", `/orders/${oid}`, { token: C2 }, [403, 404]);
  await check("B6", "đặt hàng giỏ rỗng", "POST", "/orders", { token: C, body: { receiver_name: "A", receiver_phone: "0912345678", shipping_address: "x", payment_method: "cod" } }, [400, 409]);
  // B7
  await check("B7", "manager list orders", "GET", "/management/orders?status=pending", { token: M }, 200);
  await check("B7", "manager order detail", "GET", `/management/orders/${oid}`, { token: M }, 200);
  await check("B7", "customer hủy đơn", "PATCH", `/orders/${oid}/cancel`, { token: C, body: { reason: "Đổi ý" } }, 200);
  const afterCancel = (await req("GET", `/products/${p0?.id}`)).j?.data;
  results.push({ group: "B7", name: `hoàn kho khi hủy: ${stockOf(after)} -> ${stockOf(afterCancel)}`, ok: stockOf(afterCancel) === stockOf(before) });
  // new order -> manager flow
  await req("POST", "/cart", { token: C, body: { product_id: p0?.id, quantity: 1, ...(v ? { variant_id: v.id } : {}) } });
  const o2 = await check("B7", "đặt đơn simulated", "POST", "/orders", { token: C, body: { receiver_name: "Khách Một", receiver_phone: "0912345678", shipping_address: "1 Lê Lợi", payment_method: "simulated" } }, 201);
  const oid2 = o2.j?.data?.id || o2.j?.data?.order?.id;
  const pays = await check("B16", "GET payments của đơn (customer)", "GET", `/orders/${oid2}/payments`, { token: C }, 200);
  results.push({ group: "B16", name: "snapshot có payment_method/order_status/total_amount", ok: pays.j?.data?.payment_method === "SIMULATED" && pays.j?.data?.order_status === "PENDING_PAYMENT" && !!pays.j?.data?.total_amount && Array.isArray(pays.j?.data?.attempts) });
  await check("B16", "customer không tự gửi SUCCESS", "POST", `/payments/${oid2}/simulate`, { token: C, body: { result: "success" } }, [401, 403, 404]);
  await check("B16", "customer xem giao dịch đơn người khác", "GET", `/orders/${oid2}/payments`, { token: C2 }, 404);
  const s1 = await check("B16", "customer tạo phiên", "POST", `/orders/${oid2}/payments`, { token: C, body: {} }, 200);
  await check("B16", "customer gọi API cổng của manager", "POST", `/management/orders/${oid2}/simulate-payment`, { token: C, body: { transaction_code: s1.j?.data?.transaction_code, status: "SUCCESS" } }, 403);
  await check("B16", "manager xem giao dịch", "GET", `/management/orders/${oid2}/payments`, { token: M }, 200);
  await check("B16", "cổng trả FAILED", "POST", `/management/orders/${oid2}/simulate-payment`, { token: M, body: { transaction_code: s1.j?.data?.transaction_code, status: "FAILED" } }, 200);
  await check("B16", "kết quả muộn cho phiên đã kết thúc", "POST", `/management/orders/${oid2}/simulate-payment`, { token: M, body: { transaction_code: s1.j?.data?.transaction_code, status: "SUCCESS" } }, 409);
  const s2 = await check("B16", "customer tạo phiên mới sau FAILED", "POST", `/orders/${oid2}/payments`, { token: C, body: {} }, 200);
  await check("B16", "cổng trả SUCCESS", "POST", `/management/orders/${oid2}/simulate-payment`, { token: M, body: { transaction_code: s2.j?.data?.transaction_code, status: "SUCCESS" } }, 200);
  const paid = await req("GET", `/orders/${oid2}/payments`, { token: C });
  results.push({ group: "B16", name: `sau SUCCESS: ${paid.j?.data?.order_status}/${paid.j?.data?.payment_status}`, ok: paid.j?.data?.order_status === "PENDING_CONFIRMATION" && paid.j?.data?.payment_status === "PAID" });
  for (const st of ["confirmed", "preparing", "shipping", "delivered", "completed"])
    await check("B14", `manager -> ${st}`, "PATCH", `/management/orders/${oid2}/status`, { token: M, body: { status: st } }, 200);
  await check("B14", "chuyển trạng thái ngược", "PATCH", `/management/orders/${oid2}/status`, { token: M, body: { status: "pending_confirmation" } }, [400, 409]);
  const od = await req("GET", `/orders/${oid2}`, { token: C });
  const oi = (od.j?.data?.items || [])[0];
  const rv = await check("B7", "tạo đánh giá đơn đã nhận", "POST", `/products/${p0?.id}/reviews`, { token: C, body: { rating: 5, content: "Áo đẹp, vải mát", order_item_id: oi?.id } }, 201);
  await check("B7", "đánh giá khi chưa mua", "POST", `/products/${p0?.id}/reviews`, { token: C2, body: { rating: 5, content: "spam" } }, [400, 403, 409]);
  const rid = rv.j?.data?.id;
  await check("B7", "GET reviews sp", "GET", `/products/${p0?.id}/reviews`, {}, 200);
  if (rid) {
    await check("B7", "sửa đánh giá", "PUT", `/reviews/${rid}`, { token: C, body: { rating: 4, content: "Đẹp nhưng hơi rộng" } }, 200);
    await check("B16", "ẩn đánh giá thiếu lý do", "PATCH", `/management/reviews/${rid}/status`, { token: M, body: { status: "HIDDEN" } }, 400);
    await check("B16", "manager ẩn đánh giá", "PATCH", `/management/reviews/${rid}/status`, { token: M, body: { status: "HIDDEN", reason: "test" } }, 200);
    const mine = await check("B16", "my-reviews có cả đánh giá ẩn", "GET", "/reviews/my-reviews", { token: C }, 200);
    results.push({ group: "B16", name: "my-reviews trả lý do ẩn", ok: (mine.j?.data?.items || []).some((x) => x.id === rid && x.status === "hidden" && x.moderation_reason === "test") });
    await check("B16", "my-reviews không nhận user_id", "GET", "/reviews/my-reviews?user_id=1", { token: C }, 400);
    await check("B7", "xóa đánh giá", "DELETE", `/reviews/${rid}`, { token: C }, [200, 204]);
  }
  await check("B16", "manager list reviews", "GET", "/management/reviews", { token: M }, 200);
  // Đề bài: cổng thanh toán mô phỏng phía khách (ký kết quả, callback xác minh) + chọn dòng giỏ
  await req("DELETE", "/cart", { token: C });
  await req("POST", "/cart", { token: C, body: { product_id: p0?.id, quantity: 1, ...(v ? { variant_id: v.id } : {}) } });
  const pick = (await req("GET", "/cart", { token: C })).j?.data || [];
  await check("ĐB", "đặt hàng dòng không thuộc giỏ", "POST", "/orders", { token: C, body: { receiver_name: "A", receiver_phone: "0912345678", shipping_address: "x", payment_method: "simulated", cart_item_ids: [999999] } }, 409);
  const og = await check("ĐB", "đặt hàng chọn dòng giỏ (simulated)", "POST", "/orders", { token: C, body: { receiver_name: "Khách Một", receiver_phone: "0912345678", shipping_address: "1 Lê Lợi", payment_method: "simulated", cart_item_ids: pick.map((x) => x.id) } }, 201);
  const oid3 = og.j?.data?.id;
  const s3 = await req("POST", `/orders/${oid3}/payments`, { token: C, body: {} });
  const code3 = s3.j?.data?.transaction_code;
  await check("ĐB", "cổng: khách khác không mở được", "POST", `/orders/${oid3}/payments/gateway`, { token: C2, body: { transaction_code: code3, status: "SUCCESS" } }, 404);
  const g3 = await check("ĐB", "cổng: khách xác nhận thanh toán", "POST", `/orders/${oid3}/payments/gateway`, { token: C, body: { transaction_code: code3, status: "SUCCESS" } }, 200);
  const sig = g3.j?.data?.signature;
  const cb = (status, signature) => `/payments/callback?order_id=${oid3}&transaction_code=${encodeURIComponent(code3)}&status=${status}&signature=${signature}`;
  await check("ĐB", "callback: sửa kết quả -> sai chữ ký", "GET", cb("FAILED", sig), { token: C }, 400);
  await check("ĐB", "callback: chữ ký giả", "GET", cb("SUCCESS", "0".repeat(64)), { token: C }, 400);
  await check("ĐB", "callback: khách khác", "GET", cb("SUCCESS", sig), { token: C2 }, 404);
  await check("ĐB", "callback: hợp lệ", "GET", cb("SUCCESS", sig), { token: C }, 200);
  const paid3 = (await req("GET", `/orders/${oid3}/payments`, { token: C })).j?.data;
  results.push({ group: "ĐB", name: `sau callback: ${paid3?.order_status}/${paid3?.payment_status}`, ok: paid3?.order_status === "PENDING_CONFIRMATION" && paid3?.payment_status === "PAID" });
  await check("ĐB", "cổng: giao dịch đã kết thúc", "POST", `/orders/${oid3}/payments/gateway`, { token: C, body: { transaction_code: code3, status: "FAILED" } }, 409);
  // Đề bài: tìm/lọc đơn cho Manager
  const byId = await check("ĐB", "tìm đơn theo #mã", "GET", `/management/orders?search=%23${oid3}`, { token: M }, 200);
  results.push({ group: "ĐB", name: "tìm #mã ra đúng 1 đơn", ok: byId.j?.data?.length === 1 && byId.j.data[0].id === oid3 });
  const cod = await check("ĐB", "lọc phương thức cod", "GET", "/management/orders?payment_method=cod", { token: M }, 200);
  results.push({ group: "ĐB", name: "lọc cod chỉ ra đơn cod", ok: (cod.j?.data || []).every((x) => x.payment_method === "cod") });
  await check("ĐB", "lọc theo ngày", "GET", "/management/orders?from=2020-01-01&to=2099-12-31", { token: M }, 200);
  await check("ĐB", "lọc ngày sai thứ tự", "GET", "/management/orders?from=2026-12-31&to=2026-01-01", { token: M }, 400);
  await check("ĐB", "lọc phương thức lạ", "GET", "/management/orders?payment_method=bitcoin", { token: M }, 400);
  // Đề bài: dashboard doanh thu theo kỳ, hết hàng
  for (const period of ["day", "month", "year"]) {
    const d = await check("ĐB", `dashboard period=${period}`, "GET", `/management/dashboard?period=${period}`, { token: M }, 200);
    results.push({ group: "ĐB", name: `revenue_series ${period}`, ok: Array.isArray(d.j?.data?.revenue_series) && Array.isArray(d.j?.data?.out_of_stock_items) && typeof d.j?.data?.products_sold === "number" });
  }
  await check("ĐB", "dashboard period lạ", "GET", "/management/dashboard?period=week", { token: M }, 400);
  // Đề bài: xóa toàn bộ giỏ
  await req("POST", "/cart", { token: C, body: { product_id: p0?.id, quantity: 1, ...(v ? { variant_id: v.id } : {}) } });
  await check("ĐB", "xóa toàn bộ giỏ", "DELETE", "/cart", { token: C }, [200, 204]);
  const emptied = (await req("GET", "/cart", { token: C })).j?.data || [];
  results.push({ group: "ĐB", name: "giỏ rỗng sau khi xóa toàn bộ", ok: emptied.length === 0 });
  // B13/B17 management
  await check("B13", "dashboard", "GET", "/management/dashboard", { token: M }, 200);
  await check("B13", "management products", "GET", "/management/products", { token: M }, 200);
  await check("B13", "customer vào management", "GET", "/management/dashboard", { token: C }, 403);
  // B15 admin
  await check("B15", "admin users", "GET", "/admin/users?search=customer&role=CUSTOMER", { token: A }, 200);
  await check("B15", "chi tiết user", "GET", "/admin/users/1", { token: A }, 200);
  await check("B15", "chi tiết user không tồn tại", "GET", "/admin/users/999999", { token: A }, 404);
  await check("B15", "manager xem chi tiết user", "GET", "/admin/users/1", { token: M }, 403);
  const mgr = await check("B15", "tạo manager", "POST", "/admin/managers", { token: A, body: { full_name: "Quản Lý Test", phone: "09" + String(Date.now()).slice(-8), email: `mgr${Date.now()}@example.com`, password: "Test@1234" } }, 201);
  const mid = mgr.j?.data?.id;
  if (mid) {
    await check("B15", "khóa user", "PATCH", `/admin/users/${mid}/status`, { token: A, body: { is_active: false } }, 200);
    await check("B15", "mở khóa user", "PATCH", `/admin/users/${mid}/status`, { token: A, body: { is_active: true } }, 200);
    await check("B15", "đổi role", "PATCH", `/admin/users/${mid}/role`, { token: A, body: { role: "CUSTOMER" } }, 200);
  }
  await check("B15", "audit logs", "GET", "/admin/audit-logs", { token: A }, 200);
  await check("B17", "admin settings GET", "GET", "/admin/settings", { token: A }, 200);
  await check("B17", "public settings", "GET", "/settings", {}, 200);
  // B17: cau hinh phi giao hang va phuong thuc thanh toan
  const old = (await req("GET", "/admin/settings", { token: A })).j?.data || {};
  await check("B17", "phí ship sai định dạng", "PUT", "/admin/settings", { token: A, body: { shipping_fee: "abc" } }, 400);
  await check("B17", "tắt cả 2 phương thức", "PUT", "/admin/settings", { token: A, body: { payment_cod_enabled: "false", payment_online_enabled: "false" } }, 400);
  await check("B17", "đặt phí ship 45000, miễn phí từ 0", "PUT", "/admin/settings", { token: A, body: { shipping_fee: "45000", free_shipping_threshold: "0", payment_online_enabled: "false" } }, 200);
  const opts = await req("GET", "/checkout/options", { token: C });
  results.push({ group: "B17", name: "checkout chỉ còn COD khi tắt online", ok: (opts.j?.data?.payment_methods || []).map((x) => x.code).join() === "COD" });
  await req("POST", "/cart", { token: C, body: { product_id: p0?.id, quantity: 1, ...(v ? { variant_id: v.id } : {}) } });
  await check("B17", "đặt đơn online khi đã tắt", "POST", "/orders", { token: C, body: { receiver_name: "Khách Một", receiver_phone: "0912345678", shipping_address: "1 Lê Lợi", payment_method: "simulated" } }, 409);
  const o3 = await check("B17", "đặt đơn COD với phí mới", "POST", "/orders", { token: C, body: { receiver_name: "Khách Một", receiver_phone: "0912345678", shipping_address: "1 Lê Lợi", payment_method: "cod" } }, 201);
  results.push({ group: "B17", name: `phí ship theo cấu hình: ${o3.j?.data?.shipping_fee}`, ok: Number(o3.j?.data?.shipping_fee) === 45000 });
  if (o3.j?.data?.id) await req("PATCH", `/orders/${o3.j.data.id}/cancel`, { token: C, body: { reason: "test" } });
  await check("B17", "khôi phục cấu hình", "PUT", "/admin/settings", { token: A, body: { shipping_fee: old.shipping_fee || "30000", free_shipping_threshold: old.free_shipping_threshold || "500000", payment_cod_enabled: "true", payment_online_enabled: "true" } }, 200);
  // coupons
  await check("Mở rộng", "coupons public", "GET", "/coupons", {}, [200, 404]);
  await check("Mở rộng", "logout", "POST", "/auth/logout", { token: C, body: {} }, [200, 204, 400]);

  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"} [${r.group}] ${r.name}${r.status ? ` -> ${r.status} (mong ${r.expect})` : ""} ${r.msg || ""}`);
  const passed = results.filter((r) => r.ok).length;
  console.log(`TOTAL ${passed}/${results.length}`);
  if (passed !== results.length) process.exitCode = 1;
};
run().catch((e) => { console.error(e); process.exit(1); });
