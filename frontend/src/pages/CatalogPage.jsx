import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, RotateCcw, RefreshCw } from "lucide-react";
import { fetchCategories, fetchProducts } from "../services/api";
import { PRICE_RANGES, matchesPriceRange } from "../utils/priceRanges";
import { useCart } from "../context/CartContext";
import ProductCard from "../components/ProductCard";

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { syncWithCatalog } = useCart();

  // Trạng thái gọi API (chỉ gọi lại GET /api/products khi đổi q hoặc categoryId)
  const [appliedQ, setAppliedQ] = useState(() => searchParams.get("q") || "");
  const [keywordInput, setKeywordInput] = useState(() => searchParams.get("q") || "");
  const [categoryId, setCategoryId] = useState(() => searchParams.get("category_id") || "");

  // Trạng thái lọc giá hoàn toàn ở phía Client (KHÔNG gọi lại API)
  const [priceRange, setPriceRange] = useState(() => searchParams.get("price") || "all");

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  // Tải danh sách danh mục 1 lần
  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((data) => setCategories(data || []))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Đồng bộ URL search params khi user nhấn link ngành hàng từ Trang chủ
  useEffect(() => {
    const urlCat = searchParams.get("category_id") || "";
    const urlQ = searchParams.get("q") || "";
    if (urlCat !== categoryId) setCategoryId(urlCat);
    if (urlQ !== appliedQ) {
      setAppliedQ(urlQ);
      setKeywordInput(urlQ);
    }
  }, [searchParams]);

  // CHỈ gọi lại GET /api/products khi appliedQ hoặc categoryId thay đổi (hoặc bấm Thử lại)
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetchProducts({ q: appliedQ, categoryId }, controller.signal)
      .then((data) => {
        const list = data || [];
        setProducts(list);
        if (!appliedQ && !categoryId) syncWithCatalog(list);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message || "Không thể tải danh sách sản phẩm.");
        }
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [appliedQ, categoryId, reloadTick]);

  // Lọc khoảng giá phía Client trên dữ liệu đã tải (0 request mạng mới)
  const filteredProducts = useMemo(() => {
    return products.filter((item) => matchesPriceRange(item.price, priceRange));
  }, [products, priceRange]);

  const updateUrl = (nextQ, nextCat, nextPrice) => {
    const next = new URLSearchParams();
    if (nextQ.trim()) next.set("q", nextQ.trim());
    if (nextCat) next.set("category_id", nextCat);
    if (nextPrice && nextPrice !== "all") next.set("price", nextPrice);
    setSearchParams(next, { replace: true });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const cleaned = keywordInput.trim();
    setAppliedQ(cleaned);
    updateUrl(cleaned, categoryId, priceRange);
  };

  const handleCategoryChange = (nextCat) => {
    setCategoryId(nextCat);
    updateUrl(appliedQ, nextCat, priceRange);
  };

  const handlePriceChange = (nextPrice) => {
    setPriceRange(nextPrice);
    updateUrl(appliedQ, categoryId, nextPrice);
  };

  const handleResetFilters = () => {
    setKeywordInput("");
    setAppliedQ("");
    setCategoryId("");
    setPriceRange("all");
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilter = Boolean(appliedQ || categoryId || priceRange !== "all");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-dark sm:text-3xl">
          Danh mục sản phẩm
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Tìm kiếm theo tên, lọc theo ngành hàng và chọn nhanh khoảng giá phù hợp ngân sách
        </p>
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <section className="space-y-4 rounded-2xl border border-brand-border bg-white p-4 shadow-sm sm:p-5">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-3 md:flex-row md:items-end"
        >
          <div className="flex-1">
            <label htmlFor="catalog-search" className="mb-1 block text-xs font-semibold text-brand-dark">
              Tìm theo tên sản phẩm
            </label>
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted"
              />
              <input
                id="catalog-search"
                type="search"
                maxLength={120}
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Nhập tên laptop, chuột, phụ kiện..."
                className="w-full rounded-xl border border-brand-border bg-brand-bg/50 py-2.5 pl-9 pr-3 text-sm text-brand-text placeholder:text-brand-muted/70 focus:border-brand-primary focus:bg-white"
              />
            </div>
          </div>

          <div className="w-full md:w-52">
            <label htmlFor="catalog-category" className="mb-1 block text-xs font-semibold text-brand-dark">
              Danh mục
            </label>
            <select
              id="catalog-category"
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full rounded-xl border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus:border-brand-primary"
            >
              <option value="">Tất cả danh mục</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
          >
            <Search size={16} />
            Tìm kiếm
          </button>
        </form>

        {/* Mốc lọc giá (Client-side) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-brand-tint pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted">
              <SlidersHorizontal size={14} />
              Khoảng giá:
            </span>
            {PRICE_RANGES.map((range) => {
              const active = priceRange === range.id;
              return (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => handlePriceChange(range.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-brand-dark text-white shadow-sm"
                      : "border border-brand-border bg-brand-tint/60 text-brand-dark hover:bg-brand-soft"
                  }`}
                >
                  {range.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
            >
              <RotateCcw size={13} />
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      </section>

      {/* Thanh trạng thái số lượng kết quả */}
      {!loading && !error && (
        <div className="flex items-center justify-between text-sm text-brand-muted">
          <p>
            Hiển thị <strong className="text-brand-dark">{filteredProducts.length}</strong> sản phẩm
            {appliedQ ? (
              <>
                {" "}
                cho từ khóa <strong className="text-brand-dark">"{appliedQ}"</strong>
              </>
            ) : null}
          </p>
        </div>
      )}

      {/* Lỗi mạng / server */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-warnAccent/40 bg-brand-warnBg px-4 py-3 text-sm">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setReloadTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            <RefreshCw size={14} />
            Thử lại
          </button>
        </div>
      )}

      {/* Lưới sản phẩm */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-80 animate-pulse rounded-2xl border border-brand-border bg-white"
            />
          ))}
        </div>
      ) : !error && filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-brand-border bg-white p-10 text-center shadow-sm">
          <p className="text-base font-bold text-brand-dark">Không tìm thấy sản phẩm phù hợp</p>
          <p className="mt-1 text-sm text-brand-muted">
            Thử thay đổi từ khóa, chọn lại ngành hàng hoặc mở rộng khoảng giá.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              <RotateCcw size={15} />
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
