import { mockFetch } from "./mock";

const BASE = (import.meta.env.VITE_API_BASE_URL || "/api").trim().replace(/\/+$/, "");
const MOCK = import.meta.env.VITE_MOCK === "true";

// Deployed builds must know the backend URL at BUILD time. If it's missing,
// requests go to this site's own /api and Vercel answers with an HTML 404.
if (import.meta.env.PROD && !import.meta.env.VITE_API_BASE_URL && !MOCK) {
  console.error(
    "[LexNLand] VITE_API_BASE_URL was not set when this build was made — " +
      "set it in Vercel → Settings → Environment Variables, then Redeploy.",
  );
}
console.info("[LexNLand] API base:", BASE);

const TOKEN_KEY = "lawyer_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(message, status, reason) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

/**
 * @param {string} path  e.g. "/lawyers/requests"
 * @param {object} opts  { method, body, formData, auth }
 */
export async function api(path, opts = {}) {
  if (MOCK) return mockFetch(path, opts);

  const { method = "GET", body, formData, auth = true } = opts;
  const headers = {};
  if (auth) {
    const t = getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  if (body && !formData) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: formData ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch (_) {
    // Render free instances cold-start; the panel should say so rather than
    // showing a bare "failed to fetch".
    throw new ApiError(
      "Can't reach the server. It may be waking up — try again in a moment.",
      0,
    );
  }

  let json;
  try {
    json = await res.json();
  } catch (_) {
    // Non-JSON reply → usually the request hit the wrong server. Show where.
    throw new ApiError(
      `Unexpected response (${res.status}) from ${new URL(res.url || BASE + path, location.href).host}${path}`,
      res.status,
    );
  }

  if (!res.ok) {
    if (res.status === 401) clearToken();
    throw new ApiError(
      json.message || `Request failed (${res.status})`,
      res.status,
      json.reason,
    );
  }
  return json;
}

// ── Endpoints ───────────────────────────────────────────────
export const Lawyers = {
  login: (email, password) =>
    api("/lawyers/login", { method: "POST", body: { email, password }, auth: false }),

  forgotPassword: (email) =>
    api("/lawyers/forgot-password", { method: "POST", body: { email }, auth: false }),

  resetPassword: (email, token, password) =>
    api("/lawyers/reset-password", {
      method: "POST",
      body: { email, token, password },
      auth: false,
    }),

  register: (formData) =>
    api("/lawyers/register", { method: "POST", body: formData, formData: true, auth: false }),

  me: () => api("/lawyers/me"),
  updateMe: (patch) => api("/lawyers/me", { method: "PATCH", body: patch }),

  services: () => api("/lawyers/services", { auth: false }),
  dashboard: () => api("/lawyers/dashboard"),

  requests: () => api("/lawyers/requests"),
  cases: (status = "active") => api(`/lawyers/cases?status=${status}`),

  queries: (scope = "open") => api(`/lawyers/queries?scope=${scope}`),
  query: (id) => api(`/lawyers/queries/${id}`),
  quoteQuery: (id, { serviceSlug, amount, days, note }) =>
    api(`/lawyers/queries/${id}/quote`, { method: "POST", body: { serviceSlug, amount, days, note } }),
  answerQuery: (id, text) =>
    api(`/lawyers/queries/${id}/answer`, { method: "POST", body: { text } }),
  reportQuery: (id, reason, messageId) =>
    api(`/lawyers/queries/${id}/report`, {
      method: "POST",
      body: { reason, messageId },
    }),
  case: (id) => api(`/lawyers/cases/${id}`),

  accept: (id) => api(`/lawyers/cases/${id}/accept`, { method: "POST" }),
  reject: (id) => api(`/lawyers/cases/${id}/reject`, { method: "POST" }),
  setStatus: (id, status, note = "") =>
    api(`/lawyers/cases/${id}/status`, { method: "PATCH", body: { status, note } }),
  complete: (id) => api(`/lawyers/cases/${id}/complete`, { method: "POST" }),
  sendQuote: (id, { amount, days, note }) =>
    api(`/lawyers/cases/${id}/quote`, { method: "POST", body: { amount, days, note } }),
  uploadDeliverable: (id, files) => {
    const fd = new FormData();
    [...files].forEach((f) => fd.append("files", f));
    return api(`/lawyers/cases/${id}/deliverable`, {
      method: "POST",
      body: fd,
      formData: true,
    });
  },

  chats: () => api("/lawyers/chats"),
  messages: (caseId) => api(`/lawyers/chats/${caseId}/messages`),
  send: (caseId, text, file) => {
    const fd = new FormData();
    fd.append("text", text || "");
    if (file) fd.append("file", file);
    return api(`/lawyers/chats/${caseId}/messages`, {
      method: "POST",
      body: fd,
      formData: true,
    });
  },
  poll: (caseId, since) =>
    api(`/lawyers/chats/${caseId}/poll?since=${encodeURIComponent(since)}`),

  reportChat: (caseId, reason, messageId) =>
    api(`/lawyers/chats/${caseId}/report`, {
      method: "POST",
      body: { reason, messageId },
    }),

  earnings: () => api("/lawyers/earnings"),
  notifications: () => api("/lawyers/notifications"),
  readAll: () => api("/lawyers/notifications/read-all", { method: "PATCH" }),
};
