import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LogIn, UserPlus, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function AuthPage() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const { login, register, isAuthenticated, user, logout } = useAuth();
  const { showToast } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        await register({ email, password });
        showToast("Đăng ký và đăng nhập thành công!", "success");
      } else {
        await login({ email, password });
        showToast("Đăng nhập thành công!", "success");
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || "Không thể xác thực tài khoản.");
    } finally {
      setSubmitting(false);
    }
  };

  if (isAuthenticated && user) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-brand-border bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-brand-dark">Bạn đã đăng nhập</h1>
        <p className="mt-2 text-sm text-brand-muted">
          Tài khoản: <strong className="text-brand-dark">{user.email}</strong> ({user.role})
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(redirectTo)}
            className="rounded-xl bg-brand-primary px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            Tiếp tục mua sắm
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-xl border border-brand-border px-4 py-2 text-sm font-semibold text-brand-dark hover:bg-brand-tint"
          >
            Đăng xuất
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-7">
      <div className="grid grid-cols-2 rounded-xl bg-brand-tint p-1">
        <button
          type="button"
          onClick={() => {
            setMode("login");
            setError("");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${
            mode === "login"
              ? "bg-white text-brand-dark shadow-sm"
              : "text-brand-muted hover:text-brand-dark"
          }`}
        >
          <LogIn size={16} />
          Đăng nhập
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("register");
            setError("");
          }}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${
            mode === "register"
              ? "bg-white text-brand-dark shadow-sm"
              : "text-brand-muted hover:text-brand-dark"
          }`}
        >
          <UserPlus size={16} />
          Đăng ký
        </button>
      </div>

      <h1 className="mt-5 text-xl font-extrabold text-brand-dark">
        {mode === "login" ? "Đăng nhập tài khoản" : "Tạo tài khoản khách hàng"}
      </h1>
      <p className="mt-1 text-xs text-brand-muted">
        {mode === "login"
          ? "Đăng nhập để đặt hàng COD nhanh chóng và bảo toàn giỏ hàng."
          : "Đăng ký miễn phí bằng email và mật khẩu từ 8 ký tự trở lên."}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-medium text-rose-900"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="auth-email" className="mb-1 block text-xs font-semibold text-brand-dark">
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            required
            maxLength={254}
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="khachhang@example.com"
            className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary"
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="mb-1 block text-xs font-semibold text-brand-dark">
            Mật khẩu (8–128 ký tự)
          </label>
          <input
            id="auth-password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-brand-border px-3.5 py-2.5 text-sm focus:border-brand-primary"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-60"
        >
          {submitting
            ? "Đang xử lý..."
            : mode === "login"
            ? "Đăng nhập"
            : "Đăng ký & Đăng nhập"}
        </button>
      </form>
    </div>
  );
}
