// Khung trò chuyện: tiến độ 3 bước, ô chọn có biểu tượng, bong bóng, thẻ kết quả (ProductCard compact của B), ô gõ tự do.
import { useEffect, useRef, useState } from "react";
import { AlertCircle, BatteryFull, Briefcase, CircleDollarSign, Feather, Gamepad2, GraduationCap, Palette, RotateCcw, SendHorizontal, ShieldCheck, Sparkles, Wallet, X, Zap } from "lucide-react";
import ProductCard from "../ProductCard";
import { formatTagLabel } from "../../utils/format";
import AdvisorAvatar from "./AdvisorAvatar";

const SAMPLE_QUESTIONS = [
  "Laptop học tập dưới 15 triệu, pin trâu",
  "Chơi game 15-25 triệu, cần hiệu năng mạnh",
  "Máy mỏng nhẹ đi làm văn phòng",
];
const STEP_LABELS = ["Nhu cầu", "Ngân sách", "Ưu tiên"];
const ICONS = {
  "hoc-tap": GraduationCap, "van-phong": Briefcase, gaming: Gamepad2, "do-hoa": Palette,
  "lt-15m": Wallet, "15-25m": Wallet, "gt-25m": Wallet,
  "pin-trau": BatteryFull, "mong-nhe": Feather, "hieu-nang": Zap, "gia-tot": CircleDollarSign,
};
const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-1";

function labelOf(questions, key, value) {
  const step = questions?.steps.find((s) => s.key === key);
  return step?.options.find((o) => o.id === value)?.label ?? formatTagLabel(value);
}

function Progress({ index }) {
  return (
    <ol className="flex gap-1.5 px-4 pt-3" aria-label={`Bước ${index + 1} trên 3`}>
      {STEP_LABELS.map((label, i) => (
        <li key={label} className="flex-1">
          <div className={`h-1.5 rounded-full transition-colors ${i <= index ? "bg-brand-primary" : "bg-brand-border"}`} />
          <span className={`mt-1 block text-[11px] ${i === index ? "font-semibold text-brand-primary" : "text-gray-400"}`}>{i + 1}. {label}</span>
        </li>
      ))}
    </ol>
  );
}

function OptionGrid({ options, columns, onPick }) {
  return (
    <div className="adv-in space-y-2 pl-1">
      <div className={columns === 1 ? "space-y-2" : "grid grid-cols-2 gap-2"}>
        {options.map((option) => {
          const Icon = ICONS[option.id] || Sparkles;
          return (
            <button key={option.id} type="button" onClick={() => onPick(option)}
              className={`group flex items-center gap-2.5 rounded-xl border border-brand-border bg-white px-3 py-2.5 text-left text-sm font-medium text-brand-text shadow-sm transition hover:-translate-y-0.5 hover:border-brand-primary hover:shadow ${focusRing}`}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-primary transition group-hover:bg-brand-primary group-hover:text-white"><Icon size={16} /></span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
      <button type="button" onClick={() => onPick(null)} className={`w-full rounded-xl border border-dashed border-gray-300 px-3 py-2 text-sm text-gray-500 transition hover:border-brand-primary hover:text-brand-primary ${focusRing}`}>Chưa biết</button>
    </div>
  );
}

function CriteriaChips({ message, questions, onEdit }) {
  const c = message.criteria || {};
  const fixed = [["need", 0], ["budget", 1], ["priority", 2]].filter(([key]) => c[key]);
  if (!fixed.length && !(c.tags || []).length) return null;
  return (
    <div className="mb-2 flex flex-wrap gap-1.5" aria-label="Tiêu chí đang áp dụng">
      {fixed.map(([key, index]) => (
        <button key={key} type="button" onClick={() => onEdit(index)} title="Bấm để đổi" className={`rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand-primary transition hover:bg-brand-primary hover:text-white ${focusRing}`}>
          {labelOf(questions, key, c[key])} ✎
        </button>
      ))}
      {(c.tags || []).map((tag) => <span key={tag} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600">{formatTagLabel(tag)}</span>)}
    </div>
  );
}

function Bubble({ message, questions, status, avatar, onEdit, onRetry, onRestart, isLast }) {
  const mine = message.from === "user";
  const error = message.kind === "error";
  return (
    <div className={`adv-in flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
      {!mine && <AdvisorAvatar state={isLast ? avatar : "idle"} size={26} className="shrink-0" />}
      <div className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${mine ? "rounded-br-sm bg-brand-primary text-white" : error ? "rounded-bl-sm border border-red-200 bg-red-50 text-red-700" : "rounded-bl-sm bg-white text-brand-text shadow-sm"}`}>
        <p className={error ? "flex items-start gap-1.5" : ""}>{error && <AlertCircle size={16} className="mt-0.5 shrink-0" />}<span>{message.text}</span></p>
        {message.kind === "result" && message.items.length > 0 && (
          <div className="mt-2">
            <CriteriaChips message={message} questions={questions} onEdit={onEdit} />
            <div className="space-y-2">
              {message.items.map((item) => (
                <ProductCard key={item.id} product={item} variant="compact" score={item.score} reasons={item.reasons} badge={item.badge} />
              ))}
            </div>
            {message.mode === "ai" && <p className="mt-2 flex items-center gap-1 text-xs text-gray-400"><Sparkles size={11} /> Gợi ý có hỗ trợ AI; giá và tồn kho lấy từ cửa hàng.</p>}
            {isLast && (
              <button type="button" onClick={onRestart} className={`mt-2 inline-flex items-center gap-1 rounded text-xs text-brand-primary hover:underline ${focusRing}`}><RotateCcw size={12} /> Tư vấn lại từ đầu</button>
            )}
          </div>
        )}
        {error && isLast && status === "error" && (
          <button type="button" onClick={onRetry} className={`mt-2 rounded-full border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100 ${focusRing}`}>Thử lại</button>
        )}
      </div>
    </div>
  );
}

export default function AdvisorPanel({ advisor, onClose }) {
  const { questions, messages, awaiting, status, avatar, pick, edit, send, retry, start } = advisor;
  const [text, setText] = useState("");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, status, awaiting]);
  useEffect(() => { // Trên điện thoại không tự bật bàn phím khi mở khung.
    if (window.matchMedia("(min-width: 640px)").matches) inputRef.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const options = awaiting ? questions?.steps[awaiting.index]?.options ?? [] : [];
  const submit = (event) => { event.preventDefault(); if (text.trim()) { send(text); setText(""); } };
  const showSamples = !messages.some((m) => m.kind === "result") && !awaiting && status !== "loading";

  return (
    <section role="dialog" aria-label="Trợ lý tư vấn laptop"
      className="fixed inset-x-0 bottom-0 z-50 flex h-[85vh] flex-col overflow-hidden rounded-t-2xl border border-brand-border bg-brand-bg shadow-2xl sm:inset-x-auto sm:bottom-24 sm:right-5 sm:h-[min(36rem,calc(100vh-8rem))] sm:w-[24rem] sm:rounded-2xl">
      <header className="flex items-center gap-3 bg-gradient-to-r from-brand-dark to-brand-primary px-4 py-3 text-white">
        <div className="relative shrink-0">
          <AdvisorAvatar state={avatar} size={40} />
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-brand-dark bg-emerald-400" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-tight">Mai · Trợ lý tư vấn</p>
          <p className="text-xs text-white/70">Chọn đúng laptop trong 3 câu hỏi</p>
        </div>
        <button type="button" onClick={start} aria-label="Làm lại từ đầu" title="Làm lại từ đầu" className={`rounded-full p-2 hover:bg-white/15 ${focusRing}`}><RotateCcw size={16} /></button>
        <button type="button" onClick={onClose} aria-label="Đóng" title="Đóng" className={`rounded-full p-2 hover:bg-white/15 ${focusRing}`}><X size={18} /></button>
      </header>

      {awaiting && !awaiting.edit && <Progress index={awaiting.index} />}

      <div className="adv-scroll flex-1 space-y-3 overflow-y-auto px-3 py-3" aria-live="polite">
        {messages.map((m, i) => (
          <Bubble key={m.id} message={m} questions={questions} status={status} avatar={avatar} onEdit={edit} onRetry={retry} onRestart={start} isLast={i === messages.length - 1} />
        ))}
        {status === "loading" && (
          <div className="adv-in flex items-end gap-2" role="status" aria-label="Đang tìm sản phẩm phù hợp">
            <AdvisorAvatar state="thinking" size={26} className="shrink-0" />
            <div className="rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm"><span className="inline-flex gap-1">{[0, 1, 2].map((d) => <i key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-primary" style={{ animationDelay: `${d * 120}ms` }} />)}</span></div>
          </div>
        )}
        {awaiting && status !== "loading" && <OptionGrid options={options} columns={awaiting.index === 1 ? 1 : 2} onPick={pick} />}
        {status === "empty" && !awaiting && (
          <div className="adv-in flex flex-wrap gap-2 pl-1">
            {[["Đổi ngân sách", () => edit(1)], ["Đổi ưu tiên", () => edit(2)], ["Làm lại", start]].map(([label, run]) => (
              <button key={label} type="button" onClick={run} className={`rounded-full border border-brand-primary/40 bg-white px-3 py-1.5 text-sm text-brand-primary transition hover:bg-brand-soft ${focusRing}`}>{label}</button>
            ))}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <footer className="border-t border-brand-border bg-white px-3 pb-2 pt-2">
        {showSamples && (
          <div className="adv-hide-scroll mb-2 flex gap-1.5 overflow-x-auto pb-1" aria-label="Câu hỏi mẫu">
            {SAMPLE_QUESTIONS.map((q) => <button key={q} type="button" onClick={() => send(q)} className={`shrink-0 rounded-full bg-brand-tint px-3 py-1 text-xs text-brand-primary transition hover:bg-brand-primary hover:text-white ${focusRing}`}>{q}</button>)}
          </div>
        )}
        <form onSubmit={submit} className="flex items-center gap-2">
          <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Hoặc gõ nhu cầu của bạn..." aria-label="Gõ nhu cầu của bạn"
            className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary" />
          <button type="submit" disabled={!text.trim()} aria-label="Gửi" className={`rounded-full bg-brand-primary p-2.5 text-white transition hover:bg-brand-hover disabled:opacity-40 ${focusRing}`}><SendHorizontal size={16} /></button>
        </form>
        <p className="mt-1.5 flex items-center gap-1 text-[11px] text-gray-400">
          <ShieldCheck size={11} aria-hidden="true" /> Gợi ý tự động theo nhãn sản phẩm; giá và tồn kho lấy trực tiếp từ cửa hàng.
          {text.length > 240 && <span className="ml-auto tabular-nums">{text.length}/300</span>}
        </p>
      </footer>
    </section>
  );
}
