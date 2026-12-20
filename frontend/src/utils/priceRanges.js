// Quy ước 3 mốc giá thống nhất giữa bộ lọc Phần B và khảo sát Phần C:
// - lt-15m : price < 15.000.000 đ
// - 15-25m : 15.000.000 đ <= price <= 25.000.000 đ (gồm hai đầu mút)
// - gt-25m : price > 25.000.000 đ

export const PRICE_RANGES = [
  { id: "all", label: "Tất cả mức giá" },
  { id: "lt-15m", label: "Dưới 15 triệu" },
  { id: "15-25m", label: "15 – 25 triệu" },
  { id: "gt-25m", label: "Trên 25 triệu" },
];

export const FIFTEEN_MILLION = 15_000_000;
export const TWENTY_FIVE_MILLION = 25_000_000;

export function matchesPriceRange(price, rangeId) {
  if (!rangeId || rangeId === "all") return true;
  if (typeof price !== "number") return false;
  switch (rangeId) {
    case "lt-15m":
      return price < FIFTEEN_MILLION;
    case "15-25m":
      return price >= FIFTEEN_MILLION && price <= TWENTY_FIVE_MILLION;
    case "gt-25m":
      return price > TWENTY_FIVE_MILLION;
    default:
      return true;
  }
}
