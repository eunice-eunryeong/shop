export const API_BASE_URL = "http://localhost:3000";
export const AUTH_STORAGE_KEY = "baram-auth";

export function getAuth() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) || "null");
  } catch {
    return null;
  }
}

export function setAuth(auth) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
}

export function clearAuth() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

export async function apiRequest(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const savedAuth = getAuth();
  if (auth && savedAuth?.token) {
    headers.Authorization = `Bearer ${savedAuth.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = await response.json();

  if (!response.ok || !payload.ok) {
    const error = new Error(payload.error?.message || "요청을 처리하지 못했습니다.");
    error.code = payload.error?.code;
    error.status = response.status;
    throw error;
  }

  return payload.data;
}
