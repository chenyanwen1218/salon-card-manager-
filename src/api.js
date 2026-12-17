async function request(path, options = {}) {
  const res = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `请求失败 (${res.status})`);
  }
  return data;
}

export const api = {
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
  restoreBackup: (payload) =>
    request('/api/restore', { method: 'POST', body: JSON.stringify(payload) }),
  resetData: (mode) =>
    request('/api/reset-data', { method: 'POST', body: JSON.stringify({ mode }) }),
};
