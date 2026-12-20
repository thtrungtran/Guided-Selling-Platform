import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronRight,
  ShoppingCart,
  Minus,
  Plus,
  Cpu,
  FileText,
  Tag,
  AlertTriangle,
} from "lucide-react";
import { fetchCategories, fetchProductDetail } from "../services/api";
import { useCart } from "../context/CartContext";
import { formatPrice, formatTagLabel } from "../utils/format";
import ProductImage from "../components/ProductImage";

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [categoryName, setCategoryName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setNotFound(false);
    setError("");
    setQuantity(1);

    Promise.all([
      fetchProductDetail(id, controller.signal),
      fetchCategories(controller.signal).catch(() => []),
    ])
      .then(([prod, cats]) => {
        setProduct(prod);
        const foundCat = (cats || []).find((c) => c.id === prod.category_id);
        setCategoryName(foundCat ? foundCat.name : "Sản phẩm");
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message || "Không thể tải thông tin sản phẩm.");
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <div className="h-80 animate-pulse rounded-2xl border border-brand-border bg-white" />
        <div className="h-80 animate-pulse rounded-2xl border border-brand-border bg-white" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-brand-border bg-white p-8 text-center shadow-sm">
        <AlertTriangle size={40} className="mx-auto text-brand-warnAccent" />
        <h1 className="mt-3 text-xl font-bold text-brand-dark">Không tìm thấy sản phẩm</h1>
        <p className="mt-1.5 text-sm text-brand-muted">
          Sản phẩm này không tồn tại hoặc đã được quản trị viên ẩn khỏi danh mục.
        </p>
        <Link
          to="/catalog"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          <ArrowLeft size={16} />
          Quay lại danh mục
        </Link>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-2xl border border-brand-warnAccent/40 bg-brand-warnBg p-6 text-center">
        <p className="text-sm font-medium text-brand-text">{error || "Đã có lỗi xảy ra."}</p>
        <Link
          to="/catalog"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft size={15} />
          Về danh mục
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const maxOrderQty = Math.min(99, product.stock);
  const tags = Array.isArray(product.tags) ? product.tags : [];

  const handleAdd = () => {
    if (outOfStock) return;
    addToCart(product, quantity);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-brand-muted">
        <Link to="/" className="hover:text-brand-dark hover:underline">
          Trang chủ
        </Link>
        <ChevronRight size={14} />
        <Link
          to={`/catalog?category_id=${product.category_id}`}
          className="hover:text-brand-dark hover:underline"
        >
          {categoryName}
        </Link>
        <ChevronRight size={14} />
        <span className="font-semibold text-brand-dark">{product.name}</span>
      </nav>

      {/* Chi tiết 2 cột Responsive */}
      <div className="grid gap-6 rounded-3xl border border-brand-border bg-white p-5 shadow-sm md:grid-cols-12 sm:p-7">
        {/* Cột ảnh sản phẩm (có ảnh dự phòng) */}
        <div className="md:col-span-5">
          <ProductImage
            src={product.image_url}
            alt={product.name}
            className="h-72 w-full sm:h-96"
            iconSize={64}
          />
        </div>

        {/* Cột thông tin & CTA */}
        <div className="flex flex-col md:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand-muted">
              {categoryName}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                outOfStock
                  ? "bg-rose-100 text-rose-800"
                  : "bg-emerald-100 text-emerald-900"
              }`}
            >
              {outOfStock ? "Hết hàng" : `Còn ${product.stock} sản phẩm`}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-brand-dark sm:text-3xl">
            {product.name}
          </h1>

          <p className="mt-3 text-3xl font-extrabold text-brand-primary">
            {formatPrice(product.price)}
          </p>

          {/* Nhãn (tags) */}
          {tags.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-muted">
                <Tag size={14} />
                Nhãn:
              </span>
              {tags.map((t) => (
                <span
                  key={t}
                  className="rounded-lg bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-dark"
                >
                  #{formatTagLabel(t)}
                </span>
              ))}
            </div>
          )}

          {/* Thông số kỹ thuật */}
          <div className="mt-5 rounded-2xl border border-brand-border/80 bg-brand-bg/60 p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-brand-dark">
              <Cpu size={16} className="text-brand-primary" />
              Thông số kỹ thuật
            </h2>
            <p className="mt-1.5 whitespace-pre-line text-sm text-brand-text">
              {product.specs || "Đang cập nhật thông số kỹ thuật."}
            </p>
          </div>

          {/* Mô tả */}
          <div className="mt-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-brand-dark">
              <FileText size={16} className="text-brand-primary" />
              Mô tả sản phẩm
            </h2>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-brand-text/90">
              {product.description || "Chưa có mô tả chi tiết cho sản phẩm này."}
            </p>
          </div>

          {/* Chọn số lượng & Thêm vào giỏ */}
          <div className="mt-6 flex flex-col gap-3 border-t border-brand-tint pt-5 sm:flex-row sm:items-center">
            {!outOfStock && (
              <div className="inline-flex items-center self-start rounded-xl border border-brand-border bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Giảm số lượng"
                  className="px-3 py-2.5 text-brand-dark hover:bg-brand-tint"
                >
                  <Minus size={16} />
                </button>
                <input
                  type="number"
                  min={1}
                  max={maxOrderQty}
                  value={quantity}
                  onChange={(e) => {
                    const val = Math.floor(Number(e.target.value));
                    if (!Number.isNaN(val) && val >= 1) {
                      setQuantity(Math.min(maxOrderQty, val));
                    }
                  }}
                  aria-label="Số lượng mua"
                  className="w-14 border-x border-brand-border py-2 text-center text-sm font-bold text-brand-dark"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxOrderQty, q + 1))}
                  aria-label="Tăng số lượng"
                  className="px-3 py-2.5 text-brand-dark hover:bg-brand-tint"
                >
                  <Plus size={16} />
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
            >
              <ShoppingCart size={18} />
              {outOfStock ? "Sản phẩm đã hết hàng" : "Thêm vào giỏ hàng"}
            </button>
          </div>
        </div>
      </div>

      <div>
        <Link
          to="/catalog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
        >
          <ArrowLeft size={16} />
          Tiếp tục xem sản phẩm khác
        </Link>
      </div>
    </div>
  );
}
