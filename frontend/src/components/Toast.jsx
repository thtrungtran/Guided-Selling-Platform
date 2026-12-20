import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function Toast() {
  const { toast, dismissToast } = useCart();
  if (!toast) return null;

  const styles = {
    success: "border-brand-primary bg-brand-dark text-white",
    error: "border-brand-warnAccent bg-brand-warnBg text-brand-text",
    info: "border-brand-muted bg-white text-brand-dark",
  };

  const Icon =
    toast.type === "error" ? AlertCircle : toast.type === "info" ? Info : CheckCircle2;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-4 top-20 z-50 max-w-sm sm:left-auto sm:right-5"
    >
      <div
        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
          styles[toast.type] || styles.success
        }`}
      >
        <Icon size={18} className="mt-0.5 shrink-0" />
        <p className="flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Đóng thông báo"
          className="ml-1 opacity-75 transition hover:opacity-100"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
