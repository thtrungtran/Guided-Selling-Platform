/**
 * WIDGET TƯ VẤN (Phần C - feature/advisor-system). Layout.jsx của B đã gắn sẵn <AdvisorWidget /> ở z-50.
 * Gồm: nút nổi Mai (có lời nhắc nhẹ sau vài giây) + khung trò chuyện. Mọi mã của C nằm trong thư mục này:
 *   advisorApi.js (gọi API) · useAdvisor.js (trạng thái hội thoại) · AdvisorPanel.jsx (giao diện)
 *   AdvisorAvatar.jsx (nhân vật) · advisorStyles.js (hiệu ứng)
 * Thẻ gợi ý dùng ProductCard (variant "compact") nên nút Thêm vào giỏ chạy qua CartContext của B.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
import AdvisorAvatar from "./AdvisorAvatar";
import AdvisorPanel from "./AdvisorPanel";
import { ADVISOR_CSS } from "./advisorStyles";
import useAdvisor from "./useAdvisor";

const HINT_KEY = "advisor_hint_seen_v1";
const seenHint = () => { try { return sessionStorage.getItem(HINT_KEY) === "1"; } catch { return true; } };
const markHint = () => { try { sessionStorage.setItem(HINT_KEY, "1"); } catch { /* chế độ riêng tư: bỏ qua */ } };

export default function AdvisorWidget() {
  const [open, setOpen] = useState(false);
  const [hint, setHint] = useState(false);
  const [engaged, setEngaged] = useState(seenHint);
  const { pathname } = useLocation();
  const advisor = useAdvisor();
  const started = useRef(false);
  const { start } = advisor;

  // Lời nhắc nhẹ một lần mỗi phiên, sau 6 giây, nếu khách chưa mở trợ lý.
  useEffect(() => {
    if (seenHint()) return undefined;
    const timer = setTimeout(() => setHint(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  const dismissHint = useCallback(() => { markHint(); setHint(false); setEngaged(true); }, []);

  const toggle = useCallback(() => {
    setOpen((value) => {
      if (!value && !started.current) { started.current = true; start(); }
      return !value;
    });
    dismissHint();
  }, [dismissHint, start]);

  // Trên điện thoại, chuyển trang thì thu khung lại để không che nội dung.
  useEffect(() => {
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  }, [pathname]);

  const lift = pathname.startsWith("/cart") ? "bottom-24" : "bottom-5"; // tránh che nút Đặt hàng ở trang giỏ

  return (
    <>
      <style>{ADVISOR_CSS}</style>
      {open && <AdvisorPanel advisor={advisor} onClose={() => setOpen(false)} />}
      <div className={`fixed right-5 ${lift} z-50 ${open ? "hidden sm:block" : ""}`}>
        {hint && !open && (
          <div className="adv-in absolute bottom-full right-0 mb-3 w-60 rounded-2xl rounded-br-sm border border-brand-border bg-white p-3 text-sm text-brand-text shadow-xl" role="status">
            <button type="button" onClick={dismissHint} aria-label="Ẩn lời nhắc" className="absolute right-1.5 top-1.5 rounded-full p-1 text-gray-400 hover:bg-gray-100"><X size={14} /></button>
            <p className="pr-4">Chưa biết chọn laptop nào? <strong>Hỏi Mai</strong> nhé, chỉ mất 3 câu hỏi.</p>
          </div>
        )}
        {!engaged && !open && <span className="absolute inset-0 animate-ping rounded-full bg-brand-primary/30" aria-hidden="true" />}
        <button
          type="button"
          onClick={toggle}
          aria-label={open ? "Đóng trợ lý tư vấn" : "Mở trợ lý tư vấn"}
          aria-expanded={open}
          className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-white bg-brand-soft shadow-lg transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          <AdvisorAvatar state={advisor.avatar} size={52} className="mx-auto" />
        </button>
      </div>
    </>
  );
}
