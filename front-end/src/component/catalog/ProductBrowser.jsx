import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Row, Col, Form, Button, Alert, Offcanvas } from "react-bootstrap";
import FilterPanel from "./FilterPanel";
import ProductGrid from "./ProductGrid";
import AppPagination from "./AppPagination";
import { FilterIcon } from "../Icons";
import { productApi } from "../../services/productApi";
import { apiError } from "../../utils/axiosClient";
import { money } from "../../utils/format";
import { PRICE_RANGES, SORT_OPTIONS } from "../../config/catalog";

const PAGE_SIZE = 12;
const FILTER_KEYS = [
  "search",
  "category",
  "price",
  "minPrice",
  "maxPrice",
  "inStock",
  "onSale",
];

/** Đọc toàn bộ bộ lọc từ URL. */
const readFilters = (params) => ({
  search: params.get("search") || "",
  category: params.get("category") || "",
  price: params.get("price") || "",
  minPrice: params.get("minPrice") || "",
  maxPrice: params.get("maxPrice") || "",
  sort: params.get("sort") || "newest",
  inStock: params.get("inStock") === "true",
  onSale: params.get("onSale") === "true",
  page: Math.max(1, Number(params.get("page")) || 1),
});

/**
 * Khối duyệt sản phẩm dùng chung cho trang "Sản phẩm" và trang nhóm hàng (Áo/Quần/Phụ kiện):
 * thanh công cụ (số kết quả + sắp xếp) | cột bộ lọc riêng | chip bộ lọc đang chọn | lưới | phân trang.
 *
 * - scope: nhóm hàng hiện tại (có danh sách categories) hoặc null nếu là trang tất cả sản phẩm.
 * - categories: danh mục hiển thị trong bộ lọc.
 */
const ProductBrowser = ({ scope = null, categories = [], ready = true }) => {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const [result, setResult] = useState({
    key: null,
    products: [],
    pagination: { total: 0, pages: 0 },
    error: "",
  });
  const [showFilters, setShowFilters] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const topRef = useRef(null);

  const scopeIds = useMemo(
    () => scope?.categories.map((category) => String(category.id)) || null,
    [scope],
  );

  // Tham số gửi lên API. Trong một nhóm hàng: chưa chọn danh mục con thì lọc theo TẤT CẢ danh mục của nhóm.
  const query = useMemo(() => {
    let category = filters.category;
    if (scopeIds)
      category = scopeIds.includes(filters.category)
        ? filters.category
        : scopeIds.join(",");
    const preset = PRICE_RANGES.find(
      (option) => option.value === filters.price,
    );
    return {
      q: filters.search || undefined,
      category: category || undefined,
      sort: filters.sort,
      page: filters.page,
      limit: PAGE_SIZE,
      inStock: filters.inStock || undefined,
      onSale: filters.onSale || undefined,
      ...(preset
        ? preset.params
        : {
            minPrice: filters.minPrice || undefined,
            maxPrice: filters.maxPrice || undefined,
          }),
    };
  }, [filters, scopeIds]);

  const queryKey = JSON.stringify(query);

  // Kết quả gắn với khóa truy vấn: đổi bộ lọc hoặc bấm "Thử lại" thì tự chuyển sang đang tải.
  const requestKey = `${queryKey}#${reloadKey}`;
  const emptyScope = Boolean(scopeIds && !scopeIds.length);
  const loading = !emptyScope && (!ready || result.key !== requestKey);
  const products = emptyScope ? [] : result.products;
  const pagination = emptyScope ? { total: 0, pages: 0 } : result.pagination;
  const error = loading ? "" : result.error;

  useEffect(() => {
    if (!ready || emptyScope) return undefined;
    const abort = new AbortController();
    const request = query.q ? productApi.list : productApi.browse;
    request(JSON.parse(queryKey), abort.signal)
      .then((data) =>
        setResult({
          key: requestKey,
          products: data.data || [],
          pagination: {
            total: data.pagination?.total || 0,
            pages: data.pagination?.pages || 0,
          },
          error: "",
        }),
      )
      .catch((err) => {
        if (err.code !== "ERR_CANCELED")
          setResult((current) => ({
            ...current,
            key: requestKey,
            error: apiError(err),
          }));
      });
    return () => abort.abort();
  }, [queryKey, requestKey, ready, emptyScope, query.q]);

  /** Cập nhật một hoặc nhiều tham số; đổi bộ lọc thì quay về trang 1. */
  const update = (changes, { resetPage = true } = {}) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (
        value === "" ||
        value === null ||
        value === undefined ||
        value === false
      )
        next.delete(key);
      else next.set(key, String(value));
    });
    if (resetPage) next.delete("page");
    setParams(next);
  };

  const changePage = (page) => {
    update({ page: page > 1 ? page : "" }, { resetPage: false });
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearAll = () => {
    const next = new URLSearchParams(params);
    FILTER_KEYS.forEach((key) => next.delete(key));
    next.delete("page");
    setParams(next);
  };

  // Chip cho các bộ lọc đang áp dụng.
  const chips = [];
  if (filters.search)
    chips.push({
      key: "search",
      label: `Từ khóa: ${filters.search}`,
      clear: { search: "" },
    });
  const selectedCategory = categories.find(
    (category) => String(category.id) === filters.category,
  );
  if (selectedCategory)
    chips.push({
      key: "category",
      label: selectedCategory.name,
      clear: { category: "" },
    });
  const preset = PRICE_RANGES.find((option) => option.value === filters.price);
  if (preset)
    chips.push({ key: "price", label: preset.label, clear: { price: "" } });
  else if (filters.minPrice || filters.maxPrice) {
    const label =
      filters.minPrice && filters.maxPrice
        ? `${money(filters.minPrice)} – ${money(filters.maxPrice)}`
        : filters.minPrice
          ? `Từ ${money(filters.minPrice)}`
          : `Đến ${money(filters.maxPrice)}`;
    chips.push({ key: "range", label, clear: { minPrice: "", maxPrice: "" } });
  }
  if (filters.inStock)
    chips.push({ key: "inStock", label: "Còn hàng", clear: { inStock: "" } });
  if (filters.onSale)
    chips.push({
      key: "onSale",
      label: "Đang giảm giá",
      clear: { onSale: "" },
    });

  const panel = (
    <FilterPanel
      filters={filters}
      categoryOptions={categories}
      allCategoriesLabel={
        scope ? `Tất cả ${scope.label.toLowerCase()}` : "Tất cả danh mục"
      }
      onChange={(changes) => update(changes)}
    />
  );

  return (
    <div className="product-browser" ref={topRef}>
      <Row className="g-4">
        {/* CỘT BỘ LỌC (desktop) */}
        <Col lg={3} className="d-none d-lg-block">
          <aside className="filter-sidebar">
            <div className="filter-sidebar__title">
              <FilterIcon size={18} /> <span>Bộ lọc</span>
              {chips.length > 0 && (
                <button type="button" onClick={clearAll}>
                  Xóa hết
                </button>
              )}
            </div>
            {panel}
          </aside>
        </Col>

        {/* KẾT QUẢ */}
        <Col lg={9}>
          <div className="browser-toolbar">
            <Button
              variant="outline-dark"
              className="d-lg-none browser-toolbar__filter"
              onClick={() => setShowFilters(true)}
            >
              <FilterIcon size={16} /> Bộ lọc
              {chips.length ? ` (${chips.length})` : ""}
            </Button>
            <p className="browser-toolbar__count mb-0">
              {loading ? (
                "Đang tải…"
              ) : (
                <>
                  <strong>{pagination.total}</strong> sản phẩm
                </>
              )}
            </p>
            <Form.Group className="browser-toolbar__sort">
              <Form.Label htmlFor="sort-select" className="mb-0">
                Sắp xếp
              </Form.Label>
              <Form.Select
                id="sort-select"
                size="sm"
                value={filters.sort}
                onChange={(event) => update({ sort: event.target.value })}
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </div>

          {chips.length > 0 && (
            <div className="filter-chips">
              {chips.map((chip) => (
                <button
                  type="button"
                  key={chip.key}
                  className="filter-chip"
                  onClick={() => update(chip.clear)}
                >
                  {chip.label} <span aria-hidden="true">×</span>
                  <span className="visually-hidden">Bỏ lọc</span>
                </button>
              ))}
              <button
                type="button"
                className="filter-chips__clear"
                onClick={clearAll}
              >
                Xóa tất cả
              </button>
            </div>
          )}

          {error ? (
            <Alert variant="light" className="browser-empty">
              <p className="mb-3">Không tải được sản phẩm. {error}</p>
              <Button
                variant="dark"
                size="sm"
                onClick={() => setReloadKey((value) => value + 1)}
              >
                Thử lại
              </Button>
            </Alert>
          ) : !loading && !products.length ? (
            <div className="browser-empty">
              <h5>Chưa có sản phẩm phù hợp</h5>
              <p>Thử bỏ bớt bộ lọc hoặc tìm với từ khóa khác.</p>
              {chips.length > 0 && (
                <Button variant="dark" onClick={clearAll}>
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          ) : (
            <ProductGrid
              products={products}
              loading={loading}
              skeletonCount={PAGE_SIZE / 2}
            />
          )}

          <AppPagination
            page={filters.page}
            totalPages={pagination.pages}
            onChange={changePage}
          />
        </Col>
      </Row>

      {/* BỘ LỌC (mobile): trượt ra từ cạnh trái */}
      <Offcanvas
        show={showFilters}
        onHide={() => setShowFilters(false)}
        placement="start"
        className="filter-offcanvas"
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>Bộ lọc</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          {panel}
          <div className="filter-offcanvas__actions">
            <Button variant="outline-dark" onClick={clearAll}>
              Xóa hết
            </Button>
            <Button variant="dark" onClick={() => setShowFilters(false)}>
              Xem {pagination.total} sản phẩm
            </Button>
          </div>
        </Offcanvas.Body>
      </Offcanvas>
    </div>
  );
};

export default ProductBrowser;
