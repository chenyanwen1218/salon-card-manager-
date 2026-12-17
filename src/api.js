import { handleStaticDemoRequest } from './demoFallback';

const TOKEN_KEY = 'salon_auth_token';

let staticDemoMode = false;

export function isStaticDemoMode() {
  return staticDemoMode;
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}, { skipAuth = false } = {}) {
  const token = getAuthToken();

  if (staticDemoMode) {
    try {
      const parsedBody = options.body ? JSON.parse(options.body) : null;
      return handleStaticDemoRequest(path, options.method || 'GET', parsedBody, token);
    } catch (err) {
      if (err.status === 401 && !skipAuth) {
        setAuthToken('');
        window.dispatchEvent(new CustomEvent('salon:unauthorized'));
      }
      throw err;
    }
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(!skipAuth && token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  let res;
  try {
    res = await fetch(path, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    if (path === '/api/auth/status') {
      staticDemoMode = true;
      return handleStaticDemoRequest(path, 'GET', null, token);
    }
    throw networkErr;
  }

  const contentType = res.headers.get('content-type') || '';
  if (path === '/api/auth/status' && (res.status === 404 || !contentType.includes('application/json'))) {
    staticDemoMode = true;
    return handleStaticDemoRequest(path, 'GET', null, token);
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !skipAuth) {
    setAuthToken('');
    window.dispatchEvent(new CustomEvent('salon:unauthorized'));
  }
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data;
}

export const api = {
  authStatus: () => request('/api/auth/status', {}, { skipAuth: true }),
  login: (password) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify({ password }) }, { skipAuth: true }),
  checkSession: () => request('/api/auth/session'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  changePassword: (payload) =>
    request('/api/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),

  getState: () => request('/api/state'),
  getDashboard: () => request('/api/dashboard'),
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/api/transactions${query ? `?${query}` : ''}`);
  },
  createMember: (payload) =>
    request('/api/members', { method: 'POST', body: JSON.stringify(payload) }),
  updateMember: (memberId, payload) =>
    request(`/api/members/${memberId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  issueExtraCard: (memberId, payload) =>
    request(`/api/members/${memberId}/cards`, { method: 'POST', body: JSON.stringify(payload) }),
  rechargeCard: (memberId, cardId, payload) =>
    request(`/api/members/${memberId}/cards/${cardId}/recharge`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  patchCard: (memberId, cardId, payload) =>
    request(`/api/members/${memberId}/cards/${cardId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  refundCard: (memberId, cardId, payload) =>
    request(`/api/members/${memberId}/cards/${cardId}/refund`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  consume: (payload) =>
    request('/api/consume', { method: 'POST', body: JSON.stringify(payload) }),
  updateStore: (payload) =>
    request('/api/settings/store', { method: 'PUT', body: JSON.stringify(payload) }),
  createCardTemplate: (payload) =>
    request('/api/settings/card-templates', { method: 'POST', body: JSON.stringify(payload) }),
  updateCardTemplate: (id, payload) =>
    request(`/api/settings/card-templates/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteCardTemplate: (id) =>
    request(`/api/settings/card-templates/${id}`, { method: 'DELETE' }),
  createService: (payload) =>
    request('/api/settings/services', { method: 'POST', body: JSON.stringify(payload) }),
  updateService: (id, payload) =>
    request(`/api/settings/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteService: (id) =>
    request(`/api/settings/services/${id}`, { method: 'DELETE' }),
  downloadBackup: async () => {
    const token = getAuthToken();
    let payload;
    if (staticDemoMode) {
      payload = handleStaticDemoRequest('/api/backup', 'GET', null, token);
    } else {
      const res = await fetch('/api/backup', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.status === 401) {
        setAuthToken('');
        window.dispatchEvent(new CustomEvent('salon:unauthorized'));
        throw new Error('登录已过期，请重新登录');
      }
      if (!res.ok) throw new Error('下载备份失败');
      payload = await res.json();
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `青木造型-办卡数据备份-${date}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
  restoreBackup: (payload) =>
    request('/api/restore', { method: 'POST', body: JSON.stringify(payload) }),
  resetData: (mode) =>
    request('/api/reset-data', { method: 'POST', body: JSON.stringify({ mode }) }),
};
