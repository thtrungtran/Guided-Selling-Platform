const RAW_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function parseErrorDetail(data, fallbackMessage) {
  if (!data) return fallbackMessage;
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail)) {
    const msgs = data.detail.map((item) => item?.msg || JSON.stringify(item)).filter(Boolean);
    if (msgs.length) return msgs.join(", ");
  }
  return fallbackMessage;
}

export async function apiRequest(path, { method = "GET", body, token, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError("Không thể kết nối đến máy chủ. Hãy kiểm tra Backend FastAPI đang chạy.", 0);
  }

  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const msg = parseErrorDetail(data, `Yêu cầu thất bại (HTTP ${response.status}).`);
    throw new ApiError(msg, response.status, data);
  }
  return data;
}

// --- Catalog & Product APIs (Phần A -> Phần B) ---
export function fetchCategories(signal) {
  return apiRequest("/api/categories", { signal });
}

export function fetchProducts({ q = "", categoryId = "" } = {}, signal) {
  const params = new URLSearchParams();
  const trimmedQ = q.trim();
  if (trimmedQ) params.set("q", trimmedQ);
  if (categoryId !== "" && categoryId !== null && categoryId !== undefined) {
    params.set("category_id", String(categoryId));
  }
  const queryString = params.toString();
  return apiRequest(`/api/products${queryString ? `?${queryString}` : ""}`, { signal });
}

export function fetchProductDetail(id, signal) {
  return apiRequest(`/api/products/${encodeURIComponent(id)}`, { signal });
}

// --- Order & Tracking APIs ---
export function trackOrder(orderCode, signal) {
  return apiRequest(`/api/orders/${encodeURIComponent(orderCode.trim())}`, { signal });
}

export function placeOrder(payload, token) {
  return apiRequest("/api/orders", { method: "POST", body: payload, token });
}

// --- Auth APIs ---
export function registerAccount({ email, password }) {
  return apiRequest("/api/auth/register", {
    method: "POST",
    body: { email, password },
  });
}

export function loginAccount({ email, password }) {
  return apiRequest("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}
