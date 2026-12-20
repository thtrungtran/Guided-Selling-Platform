# Frontend React · Phần B (Trần Yến Linh)

Nhánh Git phụ trách: `feature/catalog-discovery`  
Công nghệ: **React 18 + Vite + Tailwind CSS + React Router + Lucide Icons**.

## 1. Chạy cục bộ (kết nối Backend FastAPI Phần A)

Đảm bảo Backend FastAPI của Phần A đang chạy tại `http://127.0.0.1:8000` (đã mở CORS mặc định cho `http://localhost:5173`).

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

## 2. Chức năng đã hiện thực (đồng bộ Tích hợp A–B–C)
- **Trang chủ (`/`):** Hero Banner, khối nhóm ngành hàng (`GET /api/categories`), khối sản phẩm nổi bật (`GET /api/products`) và ô tra cứu nhanh mã đơn.
- **Trang danh mục (`/catalog`):** Tìm theo tên và lọc danh mục gọi `GET /api/products?q=...&category_id=...`; lọc 3 mốc giá (`< 15 triệu`, `15–25 triệu` gồm cả hai đầu mút, `> 25 triệu`) xử lý hoàn toàn tại Client trên dữ liệu đã tải (không phát sinh lại API khi chỉ đổi giá).
- **Chi tiết sản phẩm (`/products/:id`):** Hiển thị ảnh sản phẩm (tự dùng ảnh dự phòng khi thiếu/lỗi URL), giá, tồn kho, bộ nhãn dash, thông số, mô tả; xử lý `404` khi sản phẩm ẩn/không tồn tại và khóa nút thêm khi `stock = 0`.
- **Giỏ hàng & Đặt COD (`/cart`):** Dùng chung `CartContext` (`localStorage`), giới hạn `min(99, stock)`, ánh xạ `id` → `items[].product_id` khi gọi `POST /api/orders`, giữ nguyên giỏ khi gặp `409`.
- **Tra cứu đơn hàng (`/tracking`):** Công khai không cần JWT (`GET /api/orders/{order_code}`), ánh xạ trạng thái tiếng Việt và hiển thị tiến trình đơn.
- **Đăng nhập / Đăng ký (`/auth`):** Nối trực tiếp `POST /api/auth/register` và `POST /api/auth/login` để lấy Bearer JWT đặt COD.

## 3. Điểm tích hợp cho Phần C (Phương)
- Đặt mã nguồn Widget Tư vấn vào `src/components/advisor/` (file `AdvisorWidget.jsx` đã được gắn sẵn trong `src/components/Layout.jsx` ở `z-50`).
- Dùng chung `src/components/ProductCard.jsx` (`variant="compact"`) và hook `useCart()` từ `src/context/CartContext.jsx` (truyền trường `id`).
