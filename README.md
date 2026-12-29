# Guided Selling Platform

Dự án hệ thống thông tin (phần mềm) của 3 sinh viên trường Đại học Bách khoa - ĐHQG-HCM (HCMUT)  
Bản demo cục bộ cho đồ án 1 tín chỉ. Python 3.11 trở lên, FastAPI, SQLite. Giao diện HTML/CSS/JS dùng để nghiệm thu luồng. Swagger UI ở /docs.

```text
Make sure you work in BRANCHES:
-git checkout -b your-new-branch-name 
PULL before PUSH
ENSURE commit messages are CLEAR - so we know what you’ve done
DO NOT approve pull requests on your own - we have to discuss as a team before merging it to main 
DO NOT mess up git conflicts (meaning do not delete or alter someone else’s code without permission)
No REBASE
```

# Thành viên A:
## Khởi động
### Lưu ý: đoạn dưới này chỉ dành cho MacOS
```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
export SHOP_JWT_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
python3 create_admin.py admin@example.test
uvicorn main:app --host 127.0.0.1 --port 8000
```

### Chạy cho Win (tham khảo)
```bash
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:SHOP_JWT_SECRET = (python -c "import secrets; print(secrets.token_urlsafe(48))")
python create_admin.py admin@example.test
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

Trong PowerShell, dùng `.venv\Scripts\Activate.ps1` và đặt biến bằng `$env:SHOP_JWT_SECRET = (python -c "import secrets; print(secrets.token_urlsafe(48))")`. Dùng email quản trị riêng và nhập mật khẩu khi lệnh yêu cầu. SQLite tự tạo `shop.db` và ba sản phẩm mẫu lần đầu chạy. Có thể chọn đường dẫn khác bằng `SHOP_DB` và khai báo origin frontend bằng `SHOP_CORS_ORIGINS` (mặc định hai địa chỉ Vite cổng 5173).

Mở `http://127.0.0.1:8000`, đăng ký khách, thêm sản phẩm vào giỏ, đặt COD rồi giữ mã đơn. Đăng xuất, đăng nhập bằng tài khoản quản trị và đổi trạng thái đơn. Tra cứu lại bằng mã đơn. Swagger UI cũng có thể thử endpoint yêu cầu đăng nhập qua nút Authorize bằng access token trả về từ login.

## Tích hợp với nhóm

| Nhu cầu | Endpoint |
| --- | --- |
| B đăng ký, đăng nhập | `POST /api/auth/register`, `POST /api/auth/login` (email, password) |
| B duyệt và tìm sản phẩm | `GET /api/categories`, `GET /api/products?q=...&category_id=...`, `GET /api/products/{product_id}` |
| B đặt COD | `POST /api/orders`, Bearer JWT và payload bên dưới |
| B tra cứu | `GET /api/orders/{order_code}`, chỉ trả mã, trạng thái, thời điểm tạo |
| C dùng dữ liệu sản phẩm | Endpoint sản phẩm trả `id`, `price` (đồng), `stock`, `specs`, `tags` (mảng chuỗi) |
| A quản trị sản phẩm | `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/{product_id}` |
| A xử lý đơn | `GET /api/admin/orders`, `PATCH /api/admin/orders/{order_code}/status` |

```json
{
  "recipient": "Khách Demo",
  "phone": "0901234567",
  "address": "12 Đường Mẫu, Quận 1",
  "items": [{"product_id": 1, "quantity": 1}]
}
```

Đăng ký công khai luôn tạo vai trò customer. Khi đặt hàng, server tự đọc đơn giá và trừ tồn trong cùng giao dịch SQLite. Đơn đi từ `pending` sang `shipping` rồi `completed`. Có thể chuyển từ `pending` hoặc `shipping` sang `cancelled`, khi đó hàng được hoàn tồn một lần. DELETE sản phẩm ẩn khỏi danh mục để giữ lịch sử đơn. Giỏ hàng demo lưu cục bộ trong trình duyệt. Giao diện React của nhóm và module tư vấn có thể tích hợp qua API ở trên.



# Frontend React · Phần B 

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

## 3. Điểm tích hợp cho Phần C 
- Đặt mã nguồn Widget Tư vấn vào `src/components/advisor/` (file `AdvisorWidget.jsx` đã được gắn sẵn trong `src/components/Layout.jsx` ở `z-50`).
- Dùng chung `src/components/ProductCard.jsx` (`variant="compact"`) và hook `useCart()` từ `src/context/CartContext.jsx` (truyền trường `id`).



# Khu vực tích hợp Phần C (Widget Tư vấn)

Đường dẫn file README.md ban phần này lúc đầu ở: `frontend/src/components/advisor`

Thư mục này dành riêng cho Thành viên C (`feature/advisor-system`) để không gây xung đột git với Phần B.

## Quy ước gắn vào ứng dụng React
1. Component gốc `AdvisorWidget.jsx` đã được import và render sẵn trong `src/components/Layout.jsx`.
2. Tái sử dụng thẻ sản phẩm dùng chung:
   ```jsx
   import ProductCard from "../ProductCard";
   <ProductCard
     product={item}        // { id, name, price, stock, image_url, tags }
     variant="compact"
     score={item.score}    // number | null
     reasons={item.reasons}
     badge={item.badge}
   />
   ```
3. Dùng chung giỏ hàng qua `useCart()`:
   ```jsx
   import { useCart } from "../../context/CartContext";
   const { addToCart } = useCart();
   addToCart(item, 1);
   ```
4. Sử dụng `fixed bottom-5 right-5 z-50` để nổi trên Header (`z-40`).


## Cách chạy tích hợp 3 phần A-B-C
```text
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
export SHOP_JWT_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
python3 create_admin.py admin@example.test
python -m uvicorn app_c:app --host 127.0.0.1 --port 8000
```

