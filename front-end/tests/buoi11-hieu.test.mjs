// Kiem tra Buoi 11 cua Hieu, viet lai cho front-end moi: npm test
import assert from "node:assert/strict";
import test from "node:test";
import { getReviewOverview } from "../src/utils/reviewRating.js";
import { getLoginDestination } from "../src/utils/loginRedirect.js";

test("Diem trung binh tinh tu danh sach review", () => {
  assert.deepEqual(getReviewOverview([{ rating: 5 }, { rating: 4 }]), { count: 2, average: "4.5" });
});

test("Gia tri string tu MySQL van duoc xu ly dung", () => {
  assert.deepEqual(getReviewOverview([{ rating: "4" }, { rating: "5" }, { rating: "4" }]), { count: 3, average: "4.3" });
});

test("Khong co review khong hien diem sao gia", () => {
  assert.deepEqual(getReviewOverview([]), { count: 0, average: null });
  assert.deepEqual(getReviewOverview(undefined), { count: 0, average: null });
});

test("Gia tri bat thuong khong vuot qua 0..5 sao", () => {
  assert.equal(getReviewOverview([{ rating: 99 }]).average, "5.0");
  assert.equal(getReviewOverview([{ rating: -10 }]).average, "0.0");
  assert.deepEqual(getReviewOverview([{ rating: "x" }]), { count: 0, average: null });
});

test("ADMIN va MANAGER dang nhap thi vao /management", () => {
  assert.equal(getLoginDestination("admin", null), "/management");
  assert.equal(getLoginDestination("manager", "/cart"), "/management");
});

test("CUSTOMER dang nhap tu trang login thi ve /", () => {
  assert.equal(getLoginDestination("customer", undefined), "/");
});

test("CUSTOMER tro lai trang hop le da yeu cau truoc khi login", () => {
  assert.equal(getLoginDestination("customer", "/cart"), "/cart");
  assert.equal(getLoginDestination("customer", "/orders/123"), "/orders/123");
  assert.equal(getLoginDestination("customer", "/products/10"), "/products/10");
});

test("Khong redirect CUSTOMER den URL ngoai hoac trang quan tri", () => {
  assert.equal(getLoginDestination("customer", "//example.com"), "/");
  assert.equal(getLoginDestination("customer", "https://example.com"), "/");
  assert.equal(getLoginDestination("customer", "/\\example.com"), "/");
  assert.equal(getLoginDestination("customer", "/management"), "/");
  assert.equal(getLoginDestination("customer", "/management/orders"), "/");
});
