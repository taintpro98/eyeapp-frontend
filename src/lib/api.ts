const API_BASE = `${import.meta.env.VITE_BACKEND_URL ?? "http://localhost:8080"}/api/v1`;

export type ApiError = {
  error: { code: string; message: string };
};

/** Path of the maintenance page; the backend answers 503 "maintenance" while MAINTENANCE_MODE is on. */
export const MAINTENANCE_PATH = "/maintenance";

/**
 * Leave the app for the maintenance page, remembering where the user was so
 * "Try again" can bring them back. A full page load stops every pending request.
 */
function goToMaintenance() {
  const { pathname, search } = window.location;
  if (pathname === MAINTENANCE_PATH) return;
  const from = encodeURIComponent(pathname + search);
  window.location.assign(`${MAINTENANCE_PATH}?from=${from}`);
}

// Registered by AuthInit to break the api → store → api circular import.
// Returns the new access token on success, or null if refresh failed (user gets logged out).
type RefreshFn = () => Promise<string | null>;
let _onRefresh: RefreshFn | null = null;
// Shared promise so concurrent 401s don't fire multiple refresh calls.
let _refreshPromise: Promise<string | null> | null = null;

export function registerRefresh(fn: RefreshFn) {
  _onRefresh = fn;
}

/**
 * Silently refresh the access token (one shared request however many callers
 * hit a 401 at once). Returns the new token, or null when the session is over.
 * Exported for callers that do not go through apiFetch (e.g. the chat stream).
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (!_onRefresh) return null;
  if (!_refreshPromise) {
    _refreshPromise = _onRefresh().finally(() => {
      _refreshPromise = null;
    });
  }
  return _refreshPromise;
}

async function doRequest(
  path: string,
  init: RequestInit,
  token?: string,
): Promise<Response> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return fetch(`${API_BASE}${path}`, { ...init, headers });
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { accessToken?: string } = {},
): Promise<T> {
  const { accessToken, ...init } = options;

  let res = await doRequest(path, init, accessToken);

  // On 401 with a bearer token in play, attempt one silent token refresh then retry.
  if (res.status === 401 && accessToken) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      res = await doRequest(path, init, newToken);
    }
  }

  const data = await res.json().catch(() => null);

  // The maintenance page opens only for the backend's own 503 with code
  // "maintenance" (MAINTENANCE_MODE). Every other failure (network errors, proxy
  // 502/503/504, our 503 "service_unavailable", 500s) stays an error of the screen
  // that asked.
  const apiCode = (data as ApiError)?.error?.code;
  if (res.status === 503 && apiCode === "maintenance") {
    goToMaintenance();
  }

  if (!res.ok) {
    const err = new Error(
      (data as ApiError)?.error?.message ?? res.statusText,
    ) as Error & {
      status: number;
      code?: string;
    };
    err.status = res.status;
    err.code = (data as ApiError)?.error?.code;
    throw err;
  }

  return data as T;
}
