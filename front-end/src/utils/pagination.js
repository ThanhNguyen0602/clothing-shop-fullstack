/** Chỉ hiện trang đầu, trang cuối và các trang quanh trang hiện tại; chỗ bị bỏ qua là "…". */
export const pageWindow = (current, total) => {
  const pages = [...new Set([1, total, current - 1, current, current + 1])]
    .filter(page => page >= 1 && page <= total)
    .sort((a, b) => a - b);
  return pages.flatMap((page, index) => (index && page - pages[index - 1] > 1 ? ['gap', page] : [page]));
};
