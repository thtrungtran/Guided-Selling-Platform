import { Link } from "react-router-dom";
import { ShoppingCart, CheckCircle2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice, formatTagLabel } from "../utils/format";
import ProductImage from "./ProductImage";

/**
 * Thẻ sản phẩm dùng chung giữa Phần B (Trang chủ, Danh mục) và Phần C (Widget Tư vấn).
 *
 * Props theo Hợp đồng Tích hợp A–B–C:
 * - product: { id, name, price, stock, image_url, tags }
 * - onAddToCart?: (product) => void (mặc định tự gọi addToCart(product, 1) từ CartContext)
 * - variant?: "grid" | "compact" (mặc định "grid")
 * - score?: number | null (chỉ hiển thị thanh % phù hợp khi là số)
 * - reasons?: string[] (lý do gợi ý từ Phần C)
 * - badge?: string | null (huy hiệu "Điểm cao nhất", "Giá thấp nhất", ...)
 */
export default function ProductCard({
  product,
  onAddToCart,
  variant = "grid",
  score = null,
  reasons = [],
  badge = null,
}) {
  const { addToCart } = useCart();
  const outOfStock = !product || product.stock <= 0;
  const tags = Array.isArray(product?.tags) ? product.tags : [];
  const hasScore = typeof score === "number" && !Number.isNaN(score);

  const handleAdd = () => {
    if (outOfStock) return;
    if (typeof onAddToCart === "function") {
      onAddToCart(product);
    } else {
      addToCart(product, 1);
    }
  };

  if (variant === "compact") {
    return (
      <article className="rounded-xl border border-brand-border bg-white p-3 shadow-sm transition hover:border-brand-muted">
        <div className="flex gap-3">
          <Link to={`/products/${product.id}`} className="shrink-0">
            <ProductImage
              src={product.image_url}
              alt={product.name}
              className="h-16 w-16"
              iconSize={24}
            />
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {badge && (
                <span className="inline-block rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-dark">
                  {badge}
                </span>
              )}
              <span
                className={`text-[11px] font-medium ${
                  outOfStock ? "text-rose-700" : "text-brand-muted"
                }`}
              >
                {outOfStock ? "Hết hàng" : `Còn ${product.stock}`}
              </span>
            </div>

            <Link
              to={`/products/${product.id}`}
              className="mt-0.5 block truncate text-sm font-bold text-brand-dark hover:underline"
              title={product.name}
            >
              {product.name}
            </Link>

            <p className="text-sm font-bold text-brand-primary">{formatPrice(product.price)}</p>

            {hasScore && (
              <div className="mt-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-soft">
                  <div
                    className="h-full rounded-full bg-brand-primary transition-all"
                    style={{ width: `${Math.max(0, Math.min(100, score))}%` }}
                  />
                </div>
                <p className="mt-0.5 text-[11px] font-semibold text-brand-muted">
                  {Math.round(score)}% phù hợp
                </p>
              </div>
            )}
          </div>
        </div>

        {Array.isArray(reasons) && reasons.length > 0 && (
          <ul className="mt-2 space-y-0.5 border-t border-brand-tint pt-2 text-xs text-brand-text/90">
            {reasons.map((reason, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-brand-primary" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-primary px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
          >
            <ShoppingCart size={13} />
            {outOfStock ? "Hết hàng" : "Thêm vào giỏ"}
          </button>
          <Link
            to={`/products/${product.id}`}
            className="flex items-center justify-center rounded-lg border border-brand-border bg-white px-3 py-1.5 text-xs font-semibold text-brand-dark transition hover:bg-brand-tint"
          >
            Chi tiết
          </Link>
        </div>
      </article>
    );
  }

  // Default variant="grid"
  return (
    <article className="group flex flex-col rounded-2xl border border-brand-border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-muted hover:shadow-md">
      <div className="relative">
        <Link to={`/products/${product.id}`} className="block">
          <ProductImage src={product.image_url} alt={product.name} className="h-44 w-full" />
        </Link>

        {badge && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-brand-dark px-2.5 py-0.5 text-xs font-semibold text-white shadow">
            {badge}
          </span>
        )}

        <span
          className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            outOfStock
              ? "bg-rose-100 text-rose-800"
              : "bg-white/95 text-brand-primary ring-1 ring-brand-border"
          }`}
        >
          {outOfStock ? "Hết hàng" : `Còn ${product.stock}`}
        </span>
      </div>

      <div className="mt-3.5 flex flex-1 flex-col">
        <Link
          to={`/products/${product.id}`}
          className="line-clamp-2 text-base font-bold text-brand-dark transition hover:text-brand-primary"
        >
          {product.name}
        </Link>

        {product.specs && (
          <p className="mt-1 line-clamp-1 text-xs text-brand-muted">{product.specs}</p>
        )}

        <p className="mt-2 text-lg font-extrabold text-brand-primary">
          {formatPrice(product.price)}
        </p>

        {tags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-brand-tint px-2 py-0.5 text-[11px] font-medium text-brand-muted"
              >
                #{formatTagLabel(tag)}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex gap-2 pt-4">
          <Link
            to={`/products/${product.id}`}
            className="flex items-center justify-center rounded-xl border border-brand-border bg-white px-3.5 py-2 text-sm font-semibold text-brand-dark transition hover:bg-brand-tint"
          >
            Chi tiết
          </Link>
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-primary px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
          >
            <ShoppingCart size={16} />
            {outOfStock ? "Hết hàng" : "Thêm vào giỏ"}
          </button>
        </div>
      </div>
    </article>
  );
}
