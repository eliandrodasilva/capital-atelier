const TOKEN_KEY = 'app-token';
const USER_KEY = 'usuario';
const ACTIVE_WALLET_KEY = 'capital-atelier-active-wallet';
const SESSION_EXPIRED_KEY = 'capital-atelier-session-expired';

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '='
    );
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

export function getStoredToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) return token;
    const usuario = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    return usuario?.token || usuario?.accessToken || null;
  } catch {
    return null;
  }
}

export function isTokenValid(token) {
  if (!token || typeof token !== 'string') return false;
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== 'number') return false;
  return payload.exp * 1000 > Date.now();
}

export function clearAuthSession({ expired = false } = {}) {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ACTIVE_WALLET_KEY);
    if (expired) {
      sessionStorage.setItem(SESSION_EXPIRED_KEY, '1');
    } else {
      sessionStorage.removeItem(SESSION_EXPIRED_KEY);
    }
  } catch {
    return;
  }
}

export function getValidToken() {
  const token = getStoredToken();
  if (!token) return null;
  if (!isTokenValid(token)) {
    clearAuthSession({ expired: true });
    return null;
  }
  return token;
}

export function hasSessionExpiredFlag() {
  try {
    return sessionStorage.getItem(SESSION_EXPIRED_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearSessionExpiredFlag() {
  try {
    sessionStorage.removeItem(SESSION_EXPIRED_KEY);
  } catch {
    return;
  }
}

export function redirectToLoginOnSessionExpired() {
  clearAuthSession({ expired: true });
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.replace('/login');
  }
}
