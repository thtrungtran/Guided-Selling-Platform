const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function formatPrice(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return "0 ₫";
  return vndFormatter.format(value);
}

export const ORDER_STATUS_META = {
  pending: {
    label: "Chờ xác nhận",
    step: 1,
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
  },
  shipping: {
    label: "Đang giao",
    step: 2,
    badgeClass: "bg-sky-100 text-sky-900 border-sky-200",
  },
  completed: {
    label: "Hoàn thành",
    step: 3,
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-200",
  },
  cancelled: {
    label: "Đã hủy",
    step: -1,
    badgeClass: "bg-rose-100 text-rose-900 border-rose-200",
  },
};

export function getOrderStatusMeta(status) {
  return (
    ORDER_STATUS_META[status] || {
      label: status || "Không xác định",
      step: 0,
      badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
    }
  );
}

// Bộ nhãn chuẩn dùng gạch nối (dash) thống nhất giữa A, B, C
// Kèm ánh xạ dự phòng cho dữ liệu mẫu ban đầu của Phần A
export const TAG_LABELS = {
  "hoc-tap": "Học tập",
  "van-phong": "Văn phòng",
  gaming: "Chơi game",
  "do-hoa": "Đồ họa",
  "pin-trau": "Pin trâu",
  "mong-nhe": "Mỏng nhẹ",
  "hieu-nang": "Hiệu năng",
  "gia-tot": "Giá tốt",
  // Nhãn mẫu cũ trong seed ban đầu (dự phòng tương thích)
  "gon-nhe": "Gọn nhẹ",
  "lap-trinh": "Lập trình",
  "thiet-ke": "Thiết kế",
  "phu-kien": "Phụ kiện",
};

export function formatTagLabel(tag) {
  if (!tag) return "";
  return TAG_LABELS[tag] || tag.replace(/-/g, " ");
}

export function formatDateTime(isoString) {
  if (!isoString) return "—";
  // SQLite CURRENT_TIMESTAMP trả dạng "YYYY-MM-DD HH:MM:SS" (UTC)
  const normalized = isoString.includes("T") ? isoString : isoString.replace(" ", "T") + "Z";
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}
