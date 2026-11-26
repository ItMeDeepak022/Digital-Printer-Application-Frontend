const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const BACKEND_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

// Simple in-memory cache for public catalog endpoints so switching tabs feels instant (zero jump)
const memoryCache = new Map();

// Stored in sessionStorage (strictly per-tab) so Customer & Admin sessions in separate browser tabs never overwrite each other
const SESSION_TOKEN_KEY = 'dh_session_token';

export function getToken() {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(SESSION_TOKEN_KEY);
}

export function setToken(token) {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('dh_token');
  localStorage.removeItem('dh_token_customer');
  localStorage.removeItem('dh_token_admin');
  localStorage.removeItem('dh_active_role');

  if (token) {
    sessionStorage.setItem(SESSION_TOKEN_KEY, token);
  } else {
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
  }
}

export function getCachedData(path) {
  return memoryCache.get(path) || null;
}

export async function apiFetch(path, { method = 'GET', body, isFormData = false } = {}) {
  const token = getToken();
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      const errData = await res.json();
      message = errData.error || message;
    }
    throw new Error(message);
  }

  if (contentType.includes('application/json')) {
    const data = await res.json();
    if (method === 'GET' && path.startsWith('/catalog/')) {
      memoryCache.set(path, data);
    }
    return data;
  }
  return res;
}

export function getAuthorizedDownloadUrl(path) {
  const token = getToken();
  const sep = path.includes('?') ? '&' : '?';
  return `${API_BASE}${path}${token ? `${sep}token=${encodeURIComponent(token)}` : ''}`;
}

export function getBackendFileUrl(relPath) {
  if (!relPath) return '';
  if (relPath.startsWith('http://') || relPath.startsWith('https://') || relPath.startsWith('data:')) {
    return relPath;
  }
  return `${BACKEND_ORIGIN}${relPath.startsWith('/') ? '' : '/'}${relPath}`;
}
