// Tinh diem trung binh tu danh sach review (rating co the la string tu MySQL).
// Moi rating duoc gioi han trong 0..5; review khong hop le bi bo qua.
export const getReviewOverview = (items = []) => {
  const ratings = (Array.isArray(items) ? items : [])
    .map(item => Number(item?.rating))
    .filter(Number.isFinite)
    .map(value => Math.min(5, Math.max(0, value)));

  if (!ratings.length) return { count: 0, average: null };

  const average = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;

  return { count: ratings.length, average: average.toFixed(1) };
};
