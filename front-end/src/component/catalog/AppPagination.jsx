import { Pagination } from 'react-bootstrap';
import { pageWindow } from '../../utils/pagination';

const AppPagination = ({ page, totalPages, onChange }) => {
  if (totalPages <= 1) return null;
  return (
    <Pagination className="app-pagination justify-content-center mt-4">
      <Pagination.Prev disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước" />
      {pageWindow(page, totalPages).map((item, index) => (item === 'gap'
        ? <Pagination.Ellipsis key={`gap-${index}`} disabled />
        : (
          <Pagination.Item key={item} active={item === page} onClick={() => item !== page && onChange(item)}>
            {item}
          </Pagination.Item>
        )))}
      <Pagination.Next disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Trang sau" />
    </Pagination>
  );
};

export default AppPagination;
