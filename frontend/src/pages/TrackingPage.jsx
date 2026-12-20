import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  PackageSearch,
  Search,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { trackOrder } from "../services/api";
import { formatDateTime, getOrderStatusMeta } from "../utils/format";

const STEPS = [
  { key: "pending", label: "Chờ xác nhận", icon: Clock },
  { key: "shipping", label: "Đang giao", icon: Truck },
  { key: "completed", label: "Hoàn thành", icon: CheckCircle2 },
];

export default function TrackingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [codeInput, setCodeInput] = useState(() => searchParams.get("code") || "");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runLookup = async (rawCode) => {
    const cleaned = rawCode.trim();
    if (!cleaned) {
      setError("Vui lòng nhập mã đơn hàng trước khi tra cứu.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    try {
      const data = await trackOrder(cleaned);
      setResult(data);
    } catch (err) {
      if (err.status === 404) {
        setError("Không tìm thấy mã đơn hàng. Vui lòng kiểm tra lại ký tự mã đơn.");
      } else {
        setError(err.message || "Không thể tra cứu đơn hàng lúc này.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initialCode = searchParams.get("code");
    if (initialCode && initialCode.trim()) {
      setCodeInput(initialCode);
      runLookup(initialCode);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = codeInput.trim();
    if (cleaned) {
      setSearchParams({ code: cleaned }, { replace: true });
    }
    runLookup(cleaned);
  };

  const statusMeta = result ? getOrderStatusMeta(result.status) : null;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark">
          <PackageSearch size={24} />
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-brand-dark sm:text-3xl">
          Tra cứu trạng thái đơn hàng
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Nhập mã đơn COD để kiểm tra tiến độ giao hàng (không cần đăng nhập)
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm"
      >
        <label htmlFor="tracking-code" className="mb-1.5 block text-xs font-semibold text-brand-dark">
          Mã đơn hàng (order_code)
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            id="tracking-code"
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Ví dụ: 9F3A8C12..."
            className="min-w-0 flex-1 rounded-xl border border-brand-border px-3.5 py-2.5 text-sm uppercase placeholder:normal-case focus:border-brand-primary"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            <Search size={16} />
            {loading ? "Đang tra..." : "Tra cứu"}
          </button>
        </div>
      </form>

      {/* Kết quả 404 / Lỗi */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-brand-warnAccent/40 bg-brand-warnBg p-4 text-sm text-brand-text"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-brand-warnAccent" />
          <span>{error}</span>
        </div>
      )}

      {/* Kết quả 200 */}
      {result && statusMeta && (
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brand-tint pb-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-muted">
                Mã đơn hàng
              </p>
              <p className="mt-0.5 break-all text-lg font-extrabold text-brand-dark">
                {result.order_code}
              </p>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>

          <p className="mt-3 text-xs text-brand-muted">
            Thời điểm đặt hàng:{" "}
            <strong className="text-brand-dark">{formatDateTime(result.created_at)}</strong>
          </p>

          {/* Tiến trình trạng thái */}
          {result.status === "cancelled" ? (
            <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-900">
              <XCircle size={20} className="shrink-0 text-rose-700" />
              <span>Đơn hàng này đã bị hủy. Tồn kho đã được hệ thống hoàn lại.</span>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-3 gap-2">
              {STEPS.map((step, index) => {
                const Icon = step.icon;
                const done = statusMeta.step >= index + 1;
                return (
                  <div
                    key={step.key}
                    className={`flex flex-col items-center rounded-xl border p-3 text-center ${
                      done
                        ? "border-brand-primary bg-brand-tint text-brand-dark"
                        : "border-brand-border/60 bg-gray-50 text-gray-400"
                    }`}
                  >
                    <Icon size={20} className={done ? "text-brand-primary" : "text-gray-400"} />
                    <span className="mt-1.5 text-xs font-bold">{step.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-4 text-[11px] text-brand-muted">
            Vì lý do bảo mật, trang tra cứu công khai chỉ hiển thị mã đơn, trạng thái xử lý và thời
            điểm tạo đơn.
          </p>
        </section>
      )}
    </div>
  );
}
