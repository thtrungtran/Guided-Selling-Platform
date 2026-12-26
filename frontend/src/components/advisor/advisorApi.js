// Gọi API tư vấn của Phần C qua apiRequest chung của B (cùng địa chỉ API, cùng cách báo lỗi).
import { apiRequest } from "../../services/api";

export const fetchQuestions = (signal) => apiRequest("/api/advisor/questions", { signal });

export const requestRecommend = (criteria, signal) =>
  apiRequest("/api/advisor/recommend", {
    method: "POST",
    body: { need: criteria.need || null, budget: criteria.budget || null, priority: criteria.priority || null },
    signal,
  });

export const requestChat = (message, signal) =>
  apiRequest("/api/advisor/chat", { method: "POST", body: { message }, signal });
