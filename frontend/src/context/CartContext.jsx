import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const CART_STORAGE_KEY = "guided_selling_cart_v1";
const MAX_QTY_PER_ITEM = 99;
const CartContext = createContext(null);

function loadStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "number" &&
        typeof item.quantity === "number" &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadStoredCart);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Bỏ qua nếu localStorage đầy hoặc bị chặn
    }
  }, [items]);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type, id: Date.now() });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(null);
  }, []);

  // Hợp đồng chung với Phần C: nhận object sản phẩm dùng trường `id`
  const addToCart = useCallback(
    (product, qty = 1) => {
      if (!product || typeof product.id !== "number") {
        const msg = "Dữ liệu sản phẩm không hợp lệ.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      const addQty = Math.max(1, Math.floor(Number(qty) || 1));
      const stock = typeof product.stock === "number" ? product.stock : 0;
      const limit = Math.min(MAX_QTY_PER_ITEM, stock);

      if (limit <= 0) {
        const msg = "Sản phẩm này hiện đã hết hàng.";
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      const existing = items.find((item) => item.id === product.id);
      const nextQty = (existing ? existing.quantity : 0) + addQty;

      if (nextQty > limit) {
        const msg = `Đã đạt số lượng tối đa có thể đặt (${limit} sản phẩm).`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      setItems((prev) => {
        const found = prev.find((item) => item.id === product.id);
        if (found) {
          return prev.map((item) =>
            item.id === product.id
              ? {
                  ...item,
                  name: product.name ?? item.name,
                  price: product.price ?? item.price,
                  stock,
                  image_url: product.image_url ?? item.image_url,
                  quantity: Math.min(limit, item.quantity + addQty),
                }
              : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: product.price,
            stock,
            image_url: product.image_url || "",
            quantity: addQty,
          },
        ];
      });

      const msg = `Đã thêm "${product.name}" vào giỏ hàng.`;
      showToast(msg, "success");
      return { ok: true, message: msg };
    },
    [items, showToast]
  );

  const updateQuantity = useCallback(
    (id, nextQty) => {
      const target = items.find((item) => item.id === id);
      if (!target) return { ok: false, message: "Không tìm thấy sản phẩm trong giỏ." };

      const parsed = Math.floor(Number(nextQty));
      if (Number.isNaN(parsed) || parsed < 1) {
        return { ok: false, message: "Số lượng tối thiểu là 1." };
      }

      const limit = Math.min(MAX_QTY_PER_ITEM, target.stock || MAX_QTY_PER_ITEM);
      if (parsed > limit) {
        const msg = `Chỉ có thể đặt tối đa ${limit} sản phẩm cho mặt hàng này.`;
        showToast(msg, "error");
        return { ok: false, message: msg };
      }

      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, quantity: parsed } : item))
      );
      return { ok: true };
    },
    [items, showToast]
  );

  const removeFromCart = useCallback(
    (id) => {
      setItems((prev) => prev.filter((item) => item.id !== id));
      showToast("Đã xóa sản phẩm khỏi giỏ hàng.", "info");
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  // Đồng bộ giá và tồn kho mới nhất khi tải lại danh mục từ Backend A
  const syncWithCatalog = useCallback((catalogProducts) => {
    if (!Array.isArray(catalogProducts) || !catalogProducts.length) return;
    const map = new Map(catalogProducts.map((p) => [p.id, p]));
    setItems((prev) =>
      prev.map((item) => {
        const latest = map.get(item.id);
        if (!latest) return { ...item, unavailable: true };
        return {
          ...item,
          name: latest.name,
          price: latest.price,
          stock: latest.stock,
          image_url: latest.image_url || "",
          unavailable: false,
        };
      })
    );
  }, []);

  // Ánh xạ sang định dạng items[].product_id khi gọi POST /api/orders của Phần A
  const toOrderItems = useCallback(
    () => items.map((item) => ({ product_id: item.id, quantity: item.quantity })),
    [items]
  );

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        syncWithCatalog,
        toOrderItems,
        toast,
        showToast,
        dismissToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart phải được dùng bên trong CartProvider.");
  return ctx;
}
