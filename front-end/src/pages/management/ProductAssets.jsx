import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';
import VariantManager from './VariantManager';
import api, { apiError, imageSrc } from '../../utils/axiosClient';
import { useToast } from '../../context/ToastContext';

const ProductAssets = () => {
  const { id } = useParams();
  const toast = useToast();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const fileRef = useRef(null);

  const refresh = useCallback(() => api.get(`management/products/${id}`)
    .then(response => { setProduct(response.data.data); setError(''); })
    .catch(err => setError(apiError(err))), [id]);

  useEffect(() => { refresh(); }, [refresh]);

  const upload = async () => {
    if (!file) { toast.error('Vui lòng chọn ảnh'); return; }
    const body = new FormData();
    body.append('image', file);
    try {
      await api.post(`products/${id}/images`, body);
      setFile(null);
      fileRef.current.value = '';
      toast.success('Đã thêm ảnh');
      refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  const removeImage = async image => {
    if (!window.confirm('Xóa ảnh này?')) return;
    try {
      await api.delete(`products/${id}/images/${image.id}`);
      toast.success('Đã xóa ảnh');
      refresh();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <Container className="py-4">
      <Link to="/management/products">← Danh sách quản lý</Link>
      <h1 className="page-title">Ảnh & biến thể — {product?.name}</h1>
      {error && <Alert variant="danger">{error}</Alert>}
      {product && (
        <>
          <Card className="p-4 mb-4">
            <h4>Bộ sưu tập hình ảnh</h4>
            <div className="d-flex flex-wrap gap-3">
              {product.images.map(image => (
                <div key={image.id}>
                  <img src={imageSrc(image.image_url)} alt="" style={{ width: 115, height: 140, objectFit: 'cover' }} /><br />
                  <Button size="sm" variant="outline-danger" onClick={() => removeImage(image)}>Xóa</Button>
                </div>
              ))}
            </div>
            <Form.Control ref={fileRef} className="mt-3" type="file" aria-label="Chọn ảnh" accept="image/jpeg,image/png,image/webp"
              onChange={event => setFile(event.target.files[0] || null)} />
            <div><Button className="mt-2" variant="dark" onClick={upload}>Thêm ảnh</Button></div>
          </Card>
          <VariantManager key={product.id} product={product} onChanged={refresh} />
        </>
      )}
    </Container>
  );
};

export default ProductAssets;
