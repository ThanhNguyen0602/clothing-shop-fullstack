import { useState } from 'react';
import { Form, Button } from 'react-bootstrap';
import { PRICE_RANGES } from '../../config/catalog';
import { ChevronDown } from '../Icons';

// Một nhóm bộ lọc có thể thu gọn/mở rộng.
const FilterSection = ({ title, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`filter-section ${open ? 'is-open' : ''}`}>
      <button type="button" className="filter-section__head" onClick={() => setOpen(value => !value)} aria-expanded={open}>
        <span>{title}</span>
        <ChevronDown />
      </button>
      {open && <div className="filter-section__body">{children}</div>}
    </section>
  );
};

/**
 * Bảng bộ lọc tách riêng khỏi lưới sản phẩm.
 * Toàn bộ trạng thái nằm trên URL (filters) để có thể chia sẻ link và bấm Back.
 */
const FilterPanel = ({ filters, categoryOptions, allCategoriesLabel, onChange }) => {
  const [range, setRange] = useState({ min: filters.minPrice, max: filters.maxPrice });
  // URL đổi khoảng giá (bấm Back, xóa bộ lọc) thì ô nhập hiện lại giá trị trên URL.
  const urlRange = `${filters.minPrice}-${filters.maxPrice}`;
  const [syncedRange, setSyncedRange] = useState(urlRange);
  if (syncedRange !== urlRange) {
    setSyncedRange(urlRange);
    setRange({ min: filters.minPrice, max: filters.maxPrice });
  }

  const applyRange = event => {
    event.preventDefault();
    const min = range.min === '' ? '' : String(Math.max(0, Number(range.min)));
    const max = range.max === '' ? '' : String(Math.max(0, Number(range.max)));
    onChange({ price: '', minPrice: min, maxPrice: max });
  };

  return (
    <div className="filter-panel">
      {categoryOptions.length > 0 && (
        <FilterSection title="Danh mục">
          <Form.Check type="radio" id="cat-all" name="filter-category" label={allCategoriesLabel}
            checked={!filters.category} onChange={() => onChange({ category: '' })} />
          {categoryOptions.map(category => (
            <Form.Check key={category.id} type="radio" id={`cat-${category.id}`} name="filter-category"
              label={category.name} checked={filters.category === String(category.id)}
              onChange={() => onChange({ category: String(category.id) })} />
          ))}
        </FilterSection>
      )}

      <FilterSection title="Khoảng giá">
        <Form.Check type="radio" id="price-all" name="filter-price" label="Tất cả mức giá"
          checked={!filters.price && !filters.minPrice && !filters.maxPrice}
          onChange={() => onChange({ price: '', minPrice: '', maxPrice: '' })} />
        {PRICE_RANGES.map(option => (
          <Form.Check key={option.value} type="radio" id={`price-${option.value}`} name="filter-price"
            label={option.label} checked={filters.price === option.value}
            onChange={() => onChange({ price: option.value, minPrice: '', maxPrice: '' })} />
        ))}
        <form className="filter-range" onSubmit={applyRange}>
          <Form.Control type="number" min={0} step={1000} placeholder="Từ" aria-label="Giá từ"
            value={range.min} onChange={event => setRange({ ...range, min: event.target.value })} />
          <span>–</span>
          <Form.Control type="number" min={0} step={1000} placeholder="Đến" aria-label="Giá đến"
            value={range.max} onChange={event => setRange({ ...range, max: event.target.value })} />
          <Button type="submit" variant="dark" size="sm"
            disabled={range.min !== '' && range.max !== '' && Number(range.min) > Number(range.max)}>
            Áp dụng
          </Button>
        </form>
      </FilterSection>

      <FilterSection title="Tình trạng">
        <Form.Check type="checkbox" id="filter-stock" label="Chỉ hiện sản phẩm còn hàng"
          checked={filters.inStock} onChange={event => onChange({ inStock: event.target.checked ? 'true' : '' })} />
        <Form.Check type="checkbox" id="filter-sale" label="Đang giảm giá"
          checked={filters.onSale} onChange={event => onChange({ onSale: event.target.checked ? 'true' : '' })} />
      </FilterSection>
    </div>
  );
};

export default FilterPanel;
