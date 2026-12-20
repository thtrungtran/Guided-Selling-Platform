import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  CheckCircle2,
  Copy,
  PackageSearch,
  Lock,
  AlertCircle,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { placeOrder } from "../services/api";
import { formatPrice } from "../utils/format";
import ProductImage from "../components/ProductImage";

export default function CartCheckoutPage() {
  const {
    items,
    subtotal,
    updateQuantity,
    removeFromCart,
    clearCart,
    toOrderItems,
    showToast,
  } = useCart();
  const { isAuthenticated, token, logout } = useAuth();

  const [recipient, setRecipient] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState(null);

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError("");

    if (!isAuthenticated || !token) {
      setError("Vui lòng đăng nhập tài khoản khách hàng trước khi đặt hàng COD.");
      return;
    }

    if (items.length === 0) {
      setError("Giỏ hàng đang trống. Hãy thêm sản phẩm trước khi đặt hàng.");
      return;
    }

    const cleanedPhone = phone.trim();
    if (!/^\+?[0-9]{9,15}$/.test(cleanedPhone)) {
      setError("Số điện thoại cần gồm 9–15 chữ số (có thể có dấu + ở đầu).");
      return;
    }

    setSubmitting(true);
    try {
      // Ánh xạ trường id trong CartContext sang items[].product_id cho POST /api/orders của Phần A
      const result = await placeOrder(
        {
          recipient: recipient.trim(),
          phone: cleanedPhone,
          address: address.trim(),
          items: toOrderItems(),
        },
        token
      );
      setPlacedOrder(result);
      clearCart();
      setRecipient("");
      setPhone("");
      setAddress("");
      showToast("Đặt hàng COD thành công!", "success");
    } catch (err) {
      if (err.status === 401) {
        logout();
        setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại (giỏ hàng vẫn được giữ nguyên).");
      } else {
        // Khi 409 thiếu hàng hoặc 422 lỗi dữ liệu: giữ nguyên giỏ hàng để khách điều chỉnh
        setError(err.message || "Không thể đặt hàng. Vui lòng thử lại.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!placedOrder?.order_code) return;
    try {
      await navigator.clipboard.writeText(placedOrder.order_code);
      showToast("Đã sao chép mã đơn hàng.", "info");
    } catch {
      showToast("Không thể sao chép tự động, vui lòng bôi đen mã đơn.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-dark sm:text-3xl">
          Giỏ hàng &amp; Đặt hàng COD
        </h1>
        <p className="mt-1 text-sm text-brand-muted">
          Kiểm tra số lượng sản phẩm và điền thông tin nhận hàng thanh toán khi nhận (COD)
        </p>
      </div>

      {/* Kết quả đặt hàng thành công */}
      {placedOrder && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2 size={26} className="mt-0.5 shrink-0 text-emerald-700" />
            <div className="min-w-0 flex-1 space-y-2">
              <h2 className="text-lg font-bold text-emerald-950">Đặt hàng COD thành công!</h2>
              <p className="text-sm text-emerald-900">
                Hãy lưu lại mã đơn hàng bên dưới để tra cứu tiến độ xử lý bất kỳ lúc nào:
              </p>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-3">
                <code className="break-all text-base font-extrabold tracking-wide text-brand-dark">
                  {placedOrder.order_code}
                </code>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-brand-border bg-brand-tint px-3 py-1.5 text-xs font-semibold text-brand-dark hover:bg-brand-soft"
                >
                  <Copy size={14} />
                  Sao chép mã
                </button>
              </div>
              <p className="text-sm font-semibold text-brand-dark">
                Tổng thanh toán COD: {formatPrice(placedOrder.total)} · Trạng thái: Chờ xác nhận
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to={`/tracking?code=${encodeURIComponent(placedOrder.order_code)}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover"
                >
                  <PackageSearch size={16} />
                  Tra cứu đơn ngay
                </Link>
                <Link
                  to="/catalog"
                  className="inline-flex items-center rounded-xl border border-brand-border bg-white px-4 py-2 text-sm font-semibold text-brand-dark hover:bg-brand-tint"
                >
                  Tiếp tục mua sắm
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 ? (
        !placedOrder && (
          <div className="rounded-2xl border border-brand-border bg-white p-10 text-center shadow-sm">
            <ShoppingBag size={44} className="mx-auto text-brand-muted/70" />
            <h2 className="mt-3 text-lg font-bold text-brand-dark">Giỏ hàng đang trống</h2>
            <p className="mt-1 text-sm text-brand-muted">
              Hãy khám phá danh mục hoặc dùng trợ lý tư vấn để chọn sản phẩm phù hợp.
            </p>
            <Link
              to="/catalog"
              className="mt-5 inline-flex items-center rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover"
            >
              Xem danh mục sản phẩm
            </Link>
          </div>
        )
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Cột danh sách giỏ hàng */}
          <section className="space-y-3 lg:col-span-7">
            <div className="rounded-2xl border border-brand-border bg-white p-4 shadow-sm sm:p-5">
              <h2 className="mb-4 text-base font-bold text-brand-dark">
                Sản phẩm trong giỏ ({items.length} mặt hàng)
              </h2>

              <div className="divide-y divide-brand-tint">
                {items.map((item) => {
                  const maxQty = Math.min(99, item.stock || 99);
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <Link to={`/products/${item.id}`} className="shrink-0">
                        <ProductImage
                          src={item.image_url}
                          alt={item.name}
                          className="h-20 w-20"
                          iconSize={26}
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/products/${item.id}`}
                          className="block font-bold text-brand-dark hover:text-brand-primary"
                        >
                          {item.name}
                        </Link>
                        <p className="text-sm font-semibold text-brand-primary">
                          {formatPrice(item.price)}
                        </p>
                        {item.unavailable ? (
                          <p className="mt-0.5 text-xs font-medium text-rose-700">
                            Sản phẩm này không còn mở bán, vui lòng xóa khỏi giỏ.
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-brand-muted">
                            Tồn kho tham khảo: {item.stock}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <div className="inline-flex items-center rounded-lg border border-brand-border">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label={`Giảm số lượng ${item.name}`}
                            className="px-2.5 py-1.5 text-brand-dark hover:bg-brand-tint disabled:opacity-40"
                          >
                            <Minus size={14} />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={maxQty}
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.id, e.target.value)}
                            aria-label={`Số lượng ${item.name}`}
                            className="w-12 border-x border-brand-border py-1 text-center text-sm font-bold text-brand-dark"
                          />
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            disabled={item.quantity >= maxQty}
                            aria-label={`Tăng số lượng ${item.name}`}
                            className="px-2.5 py-1.5 text-brand-dark hover:bg-brand-tint disabled:opacity-40"
                          >
                            <Plus size={14} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Xóa ${item.name}`}
                          className="rounded-lg p-2 text-rose-700 transition hover:bg-rose-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-brand-border pt-4">
                <span className="text-sm font-semibold text-brand-muted">Tạm tính</span>
                <span className="text-xl font-extrabold text-brand-primary">
                  {formatPrice(subtotal)}
                </span>
              </div>
            </div>
          </section>

          {/* Cột Form đặt hàng COD */}
          <section className="lg:col-span-5">
            <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-brand-dark">Thông tin giao hàng COD</h2>

              {!isAuthenticated && (
                <div className="mt-3 rounded-xl border border-brand-warnAccent/35 bg-brand-warnBg p-3.5 text-xs text-brand-text">
                  <div className="flex items-start gap-2">
                    <Lock size={16} className="mt-0.5 shrink-0 text-brand-warnAccent" />
                    <div>
                      <p className="font-bold text-brand-dark">Cần đăng nhập để đặt hàng COD</p>
                      <p className="mt-0.5 leading-relaxed">
                        Giỏ hàng của bạn vẫn được lưu giữ trên trình duyệt sau khi đăng nhập.
                      </p>
                      <Link
                        to="/auth?redirect=/cart"
                        className="mt-2 inline-block rounded-lg bg-brand-primary px-3 py-1.5 font-semibold text-white hover:bg-brand-hover"
                      >
                        Đăng nhập / Đăng ký ngay
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-900">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleCheckout} className="mt-4 space-y-3.5">
                <div>
                  <label htmlFor="cod-recipient" className="mb-1 block text-xs font-semibold text-brand-dark">
                    Họ tên người nhận *
                  </label>
                  <input
                    id="cod-recipient"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label htmlFor="cod-phone" className="mb-1 block text-xs font-semibold text-brand-dark">
                    Số điện thoại *
                  </label>
                  <input
                    id="cod-phone"
                    type="tel"
                    required
                    pattern="[+]?[0-9]{9,15}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901234567"
                    className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary"
                  />
                </div>

                <div>
                  <label htmlFor="cod-address" className="mb-1 block text-xs font-semibold text-brand-dark">
                    Địa chỉ nhận hàng *
                  </label>
                  <textarea
                    id="cod-address"
                    required
                    minLength={5}
                    maxLength={250}
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                    className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary"
                  />
                </div>

                <div className="rounded-xl bg-brand-tint/70 p-3 text-xs text-brand-muted">
                  Phương thức thanh toán: <strong className="text-brand-dark">Tiền mặt khi nhận hàng (COD)</strong>.
                  Hệ thống tự kiểm tra giá và tồn kho thực tế khi xác nhận đơn.
                </div>

                <button
                  type="submit"
                  disabled={submitting || !isAuthenticated}
                  className="w-full rounded-xl bg-brand-primary px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600"
                >
                  {submitting
                    ? "Đang gửi đơn hàng..."
                    : `Đặt hàng COD (${formatPrice(subtotal)})`}
                </button>
              </form>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
