# Khu vực tích hợp Phần C (Widget Tư vấn)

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
