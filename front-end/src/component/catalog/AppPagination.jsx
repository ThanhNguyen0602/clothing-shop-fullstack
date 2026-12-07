import { Pagination } from 'react-bootstrap';

/** Chỉ hiện trang đầu, trang cuối và các trang quanh trang hiện tại; chỗ bị bỏ qua là "…". */
export const pageWindow = (current, total) => {
  const pages = [...new Set([1, total, current - 1, current, current + 1])]
    .filter(page => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  return pages.flatMap((page, index) => (index && page - pages[index - 1] > 1 ? ['gap', page] : [page]));
};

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
