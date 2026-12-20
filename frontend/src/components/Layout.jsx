import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  Laptop,
  ShoppingCart,
  PackageSearch,
  User,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import Toast from "./Toast";
import AdvisorWidget from "./advisor/AdvisorWidget";

export default function Layout() {
  const { totalCount } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-white/15 text-white"
        : "text-brand-soft hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-brand-bg text-brand-text">
      {/* Header cố định h-16, z-40 (để Widget Phần C dùng z-50 không bị che) */}
      <header className="sticky top-0 z-40 h-16 border-b border-brand-primary/40 bg-brand-dark text-white shadow-sm">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2.5 font-bold tracking-tight text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary text-brand-soft">
              <Laptop size={20} />
            </span>
            <div className="leading-tight">
              <span className="block text-base">TechGuide Store</span>
              <span className="hidden text-[11px] font-normal text-brand-soft/80 sm:block">
                Guided Selling Platform
              </span>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Điều hướng chính">
            <NavLink to="/" end className={navClass}>
              Trang chủ
            </NavLink>
            <NavLink to="/catalog" className={navClass}>
              Sản phẩm
            </NavLink>
            <NavLink to="/tracking" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <PackageSearch size={16} />
                Tra cứu đơn
              </span>
            </NavLink>
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <Link
              to="/cart"
              onClick={() => setMobileOpen(false)}
              className="relative inline-flex items-center gap-1.5 rounded-xl bg-brand-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              <ShoppingCart size={17} />
              <span className="hidden sm:inline">Giỏ hàng</span>
              {totalCount > 0 && (
                <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand-dark">
                  {totalCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="hidden items-center gap-2 md:flex">
                <span
                  className="max-w-[150px] truncate rounded-lg bg-white/10 px-2.5 py-1.5 text-xs text-brand-soft"
                  title={user.email}
                >
                  {user.email}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  title="Đăng xuất"
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2.5 py-1.5 text-xs font-medium text-brand-soft transition hover:bg-white/10 hover:text-white"
                >
                  <LogOut size={14} />
                  Thoát
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                className="hidden items-center gap-1.5 rounded-xl border border-white/25 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/10 md:inline-flex"
              >
                <User size={16} />
                Tài khoản
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Mở menu điều hướng"
              className="inline-flex items-center justify-center rounded-lg p-2 text-brand-soft hover:bg-white/10 md:hidden"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileOpen && (
          <div className="border-b border-brand-primary/40 bg-brand-dark px-4 pb-4 pt-2 shadow-lg md:hidden">
            <nav className="flex flex-col gap-1">
              <NavLink
                to="/"
                end
                onClick={() => setMobileOpen(false)}
                className={navClass}
              >
                Trang chủ
              </NavLink>
              <NavLink
                to="/catalog"
                onClick={() => setMobileOpen(false)}
                className={navClass}
              >
                Sản phẩm
              </NavLink>
              <NavLink
                to="/tracking"
                onClick={() => setMobileOpen(false)}
                className={navClass}
              >
                Tra cứu đơn hàng
              </NavLink>
              <div className="mt-2 border-t border-white/15 pt-2">
                {isAuthenticated ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-1">
                    <span className="truncate text-xs text-brand-soft">{user.email}</span>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="rounded-lg border border-white/25 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Đăng xuất
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-brand-soft hover:bg-white/10 hover:text-white"
                  >
                    Đăng nhập / Đăng ký
                  </Link>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      <Toast />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-brand-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-brand-muted sm:flex-row">
          <p className="font-medium text-brand-dark">
            Guided Selling Platform · Đồ án 1 · Nhóm 07-L01 (HCMUT)
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/catalog" className="hover:text-brand-dark hover:underline">
              Danh mục sản phẩm
            </Link>
            <Link to="/tracking" className="hover:text-brand-dark hover:underline">
              Tra cứu đơn COD
            </Link>
            <Link to="/cart" className="hover:text-brand-dark hover:underline">
              Giỏ hàng
            </Link>
          </div>
        </div>
      </footer>

      {/* Slot gắn Widget Tư vấn của Phần C */}
      <AdvisorWidget />
    </div>
  );
}
