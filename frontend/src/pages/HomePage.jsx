import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Laptop,
  Mouse,
  PackageSearch,
  ShieldCheck,
  Truck,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { fetchCategories, fetchProducts } from "../services/api";
import { useCart } from "../context/CartContext";
import ProductCard from "../components/ProductCard";

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [quickCode, setQuickCode] = useState("");
  const { syncWithCatalog } = useCart();
  const navigate = useNavigate();

  const loadData = async (signal) => {
    setLoading(true);
    setError("");
    try {
      const [cats, prods] = await Promise.all([
        fetchCategories(signal),
        fetchProducts({}, signal),
      ]);
      setCategories(cats || []);
      setFeatured((prods || []).slice(0, 6));
      syncWithCatalog(prods || []);
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Không thể tải dữ liệu trang chủ.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    return () => controller.abort();
  }, []);

  const handleQuickTrack = (e) => {
    e.preventDefault();
    const code = quickCode.trim();
    if (!code) return;
    navigate(`/tracking?code=${encodeURIComponent(code)}`);
  };

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand-primary to-[#246A5A] p-6 text-white shadow-md sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-brand-soft">
              <Sparkles size={14} />
              Mua sắm trực tuyến tích hợp tư vấn thông minh
            </span>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Chọn đúng laptop &amp; phụ kiện công nghệ chỉ trong vài phút
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-brand-soft/95 sm:text-base">
              Duyệt danh mục rõ ràng theo khoảng giá và nhu cầu thực tế, xem thông số tồn kho
              trực tiếp và đặt hàng COD nhanh gọn không rườm rà.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/catalog"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-dark shadow transition hover:bg-brand-tint"
              >
                Khám phá ngay
                <ArrowRight size={17} />
              </Link>
              <Link
                to="/tracking"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <PackageSearch size={17} />
                Tra cứu đơn hàng
              </Link>
            </div>
          </div>

          {/* Quick highlights + order tracking shortcut */}
          <div className="space-y-3 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm lg:col-span-5">
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-brand-dark/40 p-3">
                <Truck size={18} className="text-brand-soft" />
                <p className="mt-1.5 font-bold text-white">Thanh toán COD</p>
                <p className="mt-0.5 text-brand-soft/85">Kiểm tra đơn minh bạch bằng mã</p>
              </div>
              <div className="rounded-xl bg-brand-dark/40 p-3">
                <ShieldCheck size={18} className="text-brand-soft" />
                <p className="mt-1.5 font-bold text-white">Tồn kho thực tế</p>
                <p className="mt-0.5 text-brand-soft/85">Cập nhật trực tiếp từ CSDL</p>
              </div>
            </div>

            <form onSubmit={handleQuickTrack} className="pt-1">
              <label
                htmlFor="quick-order-code"
                className="block text-xs font-semibold text-brand-soft"
              >
                Tra cứu nhanh trạng thái đơn COD
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="quick-order-code"
                  type="text"
                  value={quickCode}
                  onChange={(e) => setQuickCode(e.target.value)}
                  placeholder="Nhập mã đơn hàng..."
                  className="min-w-0 flex-1 rounded-xl border border-white/25 bg-white/95 px-3 py-2 text-sm text-brand-text placeholder:text-brand-muted/70"
                />
                <button
                  type="submit"
                  className="shrink-0 rounded-xl bg-brand-dark px-4 py-2 text-sm font-semibold text-white transition hover:bg-black/40"
                >
                  Tra cứu
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Error banner */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-warnAccent/40 bg-brand-warnBg px-4 py-3 text-sm text-brand-text">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => loadData()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            <RefreshCw size={14} />
            Thử lại
          </button>
        </div>
      )}

      {/* Nhóm ngành hàng */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-brand-dark">Nhóm ngành hàng</h2>
            <p className="text-sm text-brand-muted">Chọn nhanh danh mục bạn đang quan tâm</p>
          </div>
          <Link
            to="/catalog"
            className="text-sm font-semibold text-brand-primary hover:underline"
          >
            Xem tất cả →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-20 animate-pulse rounded-2xl border border-brand-border bg-white"
              />
            ))}
          </div>
        ) : categories.length === 0 ? (
          <p className="rounded-2xl border border-brand-border bg-white p-5 text-sm text-brand-muted">
            Chưa có danh mục sản phẩm nào.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            {categories.map((cat) => {
              const isAccessory = cat.name.toLowerCase().includes("phụ kiện");
              const Icon = isAccessory ? Mouse : Laptop;
              return (
                <Link
                  key={cat.id}
                  to={`/catalog?category_id=${cat.id}`}
                  className="group flex items-center justify-between rounded-2xl border border-brand-border bg-white p-4 shadow-sm transition hover:border-brand-primary hover:bg-brand-tint/50"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-dark transition group-hover:bg-brand-primary group-hover:text-white">
                      <Icon size={22} />
                    </span>
                    <div>
                      <p className="font-bold text-brand-dark">{cat.name}</p>
                      <p className="text-xs text-brand-muted">Xem danh sách sản phẩm</p>
                    </div>
                  </div>
                  <ArrowRight
                    size={18}
                    className="text-brand-muted transition group-hover:translate-x-1 group-hover:text-brand-primary"
                  />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Sản phẩm nổi bật (đồng bộ thuật ngữ Mục 3 Tich-hop-A-B-C) */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-brand-dark">Sản phẩm nổi bật</h2>
            <p className="text-sm text-brand-muted">
              Các sản phẩm đang mở bán cập nhật trực tiếp từ hệ thống
            </p>
          </div>
          <Link
            to="/catalog"
            className="text-sm font-semibold text-brand-primary hover:underline"
          >
            Xem toàn bộ danh mục →
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-brand-border bg-white"
              />
            ))}
          </div>
        ) : featured.length === 0 ? (
          <div className="rounded-2xl border border-brand-border bg-white p-8 text-center">
            <p className="text-sm text-brand-muted">Hiện chưa có sản phẩm nào đang mở bán.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
