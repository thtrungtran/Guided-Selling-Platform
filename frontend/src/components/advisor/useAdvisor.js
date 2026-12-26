// Máy trạng thái của cuộc trò chuyện tư vấn: khảo sát 3 bước, hỏi tự do, sửa tiêu chí, thử lại.
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchQuestions, requestChat, requestRecommend } from "./advisorApi";

const STEP_KEYS = ["need", "budget", "priority"];
const EMPTY = { need: null, budget: null, priority: null };
let counter = 0;
const id = () => `m${++counter}`;

export default function useAdvisor() {
  const [questions, setQuestions] = useState(null);
  const [messages, setMessages] = useState([]);
  const [answers, setAnswers] = useState(EMPTY);
  const [awaiting, setAwaiting] = useState(null); // { index, edit } khi đang chờ khách chọn một bước
  const [status, setStatus] = useState("idle"); // idle | loading | result | empty | error
  const abortRef = useRef(null);
  const seqRef = useRef(0);
  const retryRef = useRef(null);
  const questionsRef = useRef(null);

  const say = useCallback((from, text, extra = {}) => setMessages((list) => [...list, { id: id(), from, text, ...extra }]), []);
  useEffect(() => () => abortRef.current?.abort(), []);

  const stepTitle = (index) => questionsRef.current?.steps[index]?.title ?? "";

  const ask = useCallback((index, edit = false, intro) => {
    setAwaiting({ index, edit });
    say("bot", intro ?? stepTitle(index));
  }, [say]);

  // Gọi API: huỷ yêu cầu cũ, chỉ nhận kết quả của yêu cầu mới nhất (tránh kết quả cũ ghi đè).
  const call = useCallback(async (run, onData) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++seqRef.current;
    retryRef.current = () => call(run, onData);
    setStatus("loading");
    try {
      const data = await run(controller.signal);
      if (seq !== seqRef.current) return;
      onData(data);
    } catch (error) {
      if (error?.name === "AbortError" || seq !== seqRef.current) return;
      setStatus("error");
      say("bot", error?.status === 422 ? error.message : error?.message || "Có lỗi xảy ra, bạn thử lại nhé.", { kind: "error" });
    }
  }, [say]);

  const showResult = useCallback((data) => {
    const criteria = data.criteria || {};
    setAnswers({ need: criteria.need ?? null, budget: criteria.budget ?? null, priority: criteria.priority ?? null });
    setAwaiting(null);
    const hasItems = data.items?.length > 0;
    setStatus(hasItems ? "result" : "empty");
    say("bot", hasItems ? `Mình tìm được ${data.items.length} mẫu phù hợp:` : data.message, {
      kind: "result", items: data.items || [], criteria, mode: data.mode, emptyMessage: hasItems ? null : data.message,
    });
  }, [say]);

  const runRecommend = useCallback((next) => {
    if (!STEP_KEYS.some((key) => next[key])) {
      say("bot", "Bạn hãy chọn ít nhất một tiêu chí để mình tư vấn nhé.");
      ask(0, false, questionsRef.current?.steps[0]?.title);
      return;
    }
    call((signal) => requestRecommend(next, signal), showResult);
  }, [ask, call, say, showResult]);

  const start = useCallback(async () => {
    setMessages([]); setAnswers(EMPTY); setAwaiting(null); setStatus("loading");
    say("bot", "Chào bạn! Mình là Mai, trợ lý tư vấn laptop. Bạn trả lời 3 câu hỏi ngắn hoặc gõ nhu cầu của mình ở ô bên dưới nhé.");
    try {
      if (!questionsRef.current) {
        questionsRef.current = await fetchQuestions();
        setQuestions(questionsRef.current);
      }
      setStatus("idle");
      ask(0);
    } catch (error) {
      setStatus("error");
      retryRef.current = start;
      say("bot", error?.message || "Chưa kết nối được trợ lý.", { kind: "error" });
    }
  }, [ask, say]);

  const pick = useCallback((option) => { // option: { id, label } hoặc null (Chưa biết)
    if (!awaiting) return;
    const key = STEP_KEYS[awaiting.index];
    const next = { ...answers, [key]: option?.id ?? null };
    setAnswers(next);
    say("user", option?.label ?? "Chưa biết");
    if (awaiting.edit || awaiting.index === 2) {
      setAwaiting(null);
      runRecommend(next);
    } else {
      ask(awaiting.index + 1);
    }
  }, [answers, ask, awaiting, runRecommend, say]);

  const edit = useCallback((index) => ask(index, true, `Bạn muốn đổi ${["nhu cầu", "ngân sách", "ưu tiên"][index]} thành gì?`), [ask]);

  const send = useCallback((text) => {
    const message = text.trim().slice(0, 300);
    if (!message) return;
    setAwaiting(null);
    say("user", message);
    call((signal) => requestChat(message, signal), showResult);
  }, [call, say, showResult]);

  const retry = useCallback(() => retryRef.current?.(), []);

  const lastKind = messages[messages.length - 1]?.kind;
  const avatar = status === "loading" ? "thinking" : status === "result" && lastKind === "result" ? "happy" : status === "empty" || status === "error" ? "sorry" : "idle";

  return { questions, messages, answers, awaiting, status, avatar, start, pick, edit, send, retry };
}
