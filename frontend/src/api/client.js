/**
 * Thin fetch wrapper: adds the JWT, serialises JSON, and turns failures into ApiError.
 */
const BASE_URL = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "admit-one.token";
const USER_KEY = "admit-one.user";

/** Persist the session in localStorage (wrapped: storage can be blocked by the browser). */
export const tokenStore = {
  getToken() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  },
  set(token, user) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch { /* storage unavailable: session lasts until reload */ }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch { /* ignore */ }
  },
};

export class ApiError extends Error {
  constructor(status, data) {
    super(typeof data?.detail === "string" ? data.detail : `Request failed (${status})`);
    this.status = status;
    this.data = data;
  }
}

let onUnauthorized = () => {};
/** AuthContext registers a callback here so an expired token logs the user out. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) query.set(key, value);
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

export async function request(path, { method = "GET", body, params, auth = true } = {}) {
  const headers = { Accept: "application/json" };
  const token = tokenStore.getToken();
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE_URL}${path}${buildQuery(params)}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  if (response.status !== 204) {
    try { data = await response.json(); } catch { data = null; }
  }

  if (!response.ok) {
    if (response.status === 401 && auth && token) onUnauthorized();
    throw new ApiError(response.status, data);
  }
  return data;
}

/**
 * Convert any error into `{ message, fields }` for display.
 * `fields` maps form field names to messages (from DRF validation errors).
 */
export function parseApiError(error) {
  if (!(error instanceof ApiError)) {
    return { message: "Can't reach the server. Check your connection and try again.", fields: {} };
  }
  const data = error.data;
  if (data && typeof data === "object") {
    if (typeof data.detail === "string") return { message: data.detail, fields: {} };
    const fields = {};
    Object.entries(data).forEach(([key, value]) => {
      fields[key] = Array.isArray(value) ? value.join(" ") : String(value);
    });
    if (Object.keys(fields).length) {
      return { message: "Please fix the highlighted fields.", fields };
    }
  }
  if (error.status >= 500) {
    // A non-JSON 5xx usually means the API is down (the dev proxy answers 500 when Django isn't running).
    return {
      message:
        "We couldn't reach the server. If you're running this locally, make sure the backend is running " +
        "(python manage.py runserver) and check its terminal for errors.",
      fields: {},
    };
  }
  return { message: error.message, fields: {} };
}
