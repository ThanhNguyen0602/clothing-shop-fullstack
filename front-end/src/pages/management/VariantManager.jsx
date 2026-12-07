import { useState } from 'react';
import { Button, Card, Form, Table } from 'react-bootstrap';
import api, { apiError } from '../../utils/axiosClient';
import { useToast } from '../../context/ToastContext';
import { money } from '../../utils/format';
import './VariantManager.css';

const MAX_STOCK = 1000000;
const blank = { color: '', size: '', stock: '', price_adjustment: '' };
const sameText = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Bốn ô nhập dùng chung cho dòng thêm mới và dòng đang sửa. */
const VariantFields = ({ formId, value, onChange, sellPrice, disabled }) => {
  const input = (key, label, props) => (
    <td data-label={label}>
      <Form.Control size="sm" form={formId} aria-label={label} disabled={disabled} value={value[key]}
        onChange={event => onChange({ ...value, [key]: event.target.value })} {...props} />
    </td>
  );
  return (
    <>
      {input('color', 'Màu', { required: true, maxLength: 80, placeholder: 'VD: Đen', list: 'variant-colors' })}
      {input('size', 'Size', { required: true, maxLength: 30, placeholder: 'VD: M' })}
      {input('stock', 'Tồn kho', { type: 'number', required: true, min: 0, max: MAX_STOCK, step: 1, placeholder: 'VD: 10' })}
      {input('price_adjustment', 'Điều chỉnh giá (đ)', { type: 'number', step: 1, placeholder: '0' })}
      <td data-label="Giá bán" className="variant-table__price">{money(sellPrice(value))}</td>
    </>
  );
};

/** Thêm / sửa / xóa biến thể màu - size ngay trong bảng. */
const VariantManager = ({ product, onChanged }) => {
  const toast = useToast();
  const [draft, setDraft] = useState(blank);
  const [editing, setEditing] = useState(null); // { id, color, size, stock, price_adjustment }
  const [busy, setBusy] = useState(false);
  const { variants } = product;
  const url = `products/${product.id}/variants`;

  const basePrice = Number(product.sale_price ?? product.price);
  const sellPrice = item => basePrice + Number(item.price_adjustment || 0);

  /** Trả về thông báo lỗi, hoặc chuỗi rỗng nếu hợp lệ. */
  const check = item => {
    if (!item.color.trim() || !item.size.trim()) return 'Vui lòng nhập màu và size';
    if (variants.some(other => other.id !== item.id && sameText(other.color, item.color) && sameText(other.size, item.size))) {
      return `Đã có biến thể ${item.color.trim()} / ${item.size.trim()}`;
    }
    if (sellPrice(item) < 0) return 'Giá bán sau điều chỉnh không được âm';
    return '';
  };

  const run = async (request, message) => {
    setBusy(true);
    try {
      await request();
      toast.success(message);
      await onChanged();
      return true;
    } catch (err) {
      toast.error(apiError(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const toPayload = item => ({
    color: item.color.trim(),
    size: item.size.trim(),
    stock: Number(item.stock),
    price_adjustment: Number(item.price_adjustment || 0),
  });

  const add = async event => {
    event.preventDefault();
    const error = check(draft);
    if (error) { toast.error(error); return; }
    // Giữ lại màu để thêm nhanh các size khác của cùng màu.
    if (await run(() => api.post(url, toPayload(draft)), 'Đã thêm biến thể')) setDraft({ ...blank, color: draft.color });
  };

  const save = async event => {
    event.preventDefault();
    const error = check(editing);
    if (error) { toast.error(error); return; }
    if (await run(() => api.put(`${url}/${editing.id}`, toPayload(editing)), 'Đã cập nhật biến thể')) setEditing(null);
  };

  const remove = item => {
    if (!window.confirm(`Xóa biến thể ${item.color} / ${item.size}?`)) return;
    run(() => api.delete(`${url}/${item.id}`), 'Đã xóa biến thể');
  };

  const startEdit = item => setEditing({
    id: item.id,
    color: item.color,
    size: item.size,
    stock: String(item.stock),
    price_adjustment: String(Number(item.price_adjustment)),
  });

  return (
    <Card className="p-4">
      <h4>Biến thể màu / kích thước</h4>
      <p className="text-muted small">
        Giá bán = {money(basePrice)} + điều chỉnh giá. Nhập số âm để giảm, để trống nếu không đổi.
      </p>

      {/* Input nằm trong bảng nên liên kết với form qua thuộc tính form="..." */}
      <Form id="variant-add" onSubmit={add} />
      <Form id="variant-edit" onSubmit={save} />
      <datalist id="variant-colors">
        {[...new Set(variants.map(item => item.color))].map(color => <option key={color} value={color} />)}
      </datalist>

      <Table className="variant-table align-middle mb-0">
        <thead>
          <tr>
            <th>Màu</th><th>Size</th><th>Tồn kho</th><th>Điều chỉnh giá (đ)</th><th>Giá bán</th>
            <th><span className="visually-hidden">Thao tác</span></th>
          </tr>
        </thead>
        <tbody>
          {variants.map(item => (editing?.id === item.id ? (
            <tr key={item.id} className="is-editing">
              <VariantFields formId="variant-edit" value={editing} onChange={setEditing} sellPrice={sellPrice} disabled={busy} />
              <td className="variant-table__actions">
                <Button size="sm" variant="dark" type="submit" form="variant-edit" disabled={busy}>Lưu</Button>
                <Button size="sm" variant="outline-secondary" disabled={busy} onClick={() => setEditing(null)}>Hủy</Button>
              </td>
            </tr>
          ) : (
            <tr key={item.id}>
              <td data-label="Màu">{item.color}</td>
              <td data-label="Size">{item.size}</td>
              <td data-label="Tồn kho">{item.stock}</td>
              <td data-label="Điều chỉnh giá (đ)">{Number(item.price_adjustment).toLocaleString('vi-VN')}</td>
              <td data-label="Giá bán" className="variant-table__price">{money(sellPrice(item))}</td>
              <td className="variant-table__actions">
                <Button size="sm" variant="outline-dark" disabled={busy || Boolean(editing)} onClick={() => startEdit(item)}>Sửa</Button>
                <Button size="sm" variant="outline-danger" disabled={busy || Boolean(editing)} onClick={() => remove(item)}>Xóa</Button>
              </td>
            </tr>
          )))}
          {!variants.length && (
            <tr><td colSpan={6} className="text-muted">Chưa có biến thể. Sản phẩm đang dùng tồn kho chung.</td></tr>
          )}
        </tbody>
        <tfoot>
          <tr className="variant-table__add">
            <VariantFields formId="variant-add" value={draft} onChange={setDraft} sellPrice={sellPrice} disabled={busy} />
            <td className="variant-table__actions">
              <Button size="sm" variant="dark" type="submit" form="variant-add" disabled={busy}>Thêm biến thể</Button>
            </td>
          </tr>
        </tfoot>
      </Table>
    </Card>
  );
};

export default VariantManager;
