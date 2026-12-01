import { createHttpClient } from './httpClient.js';

let accessToken = null;
let unauthorizedListener = null;

export function setAccessToken(token) {
  accessToken = token || null;
}

export function getAccessToken() {
  return accessToken;
}

export function setUnauthorizedListener(listener) {
  unauthorizedListener = typeof listener === 'function' ? listener : null;
}

export const httpClient = createHttpClient({
  baseUrl: import.meta.env?.VITE_API_BASE_URL || '',
  getAccessToken: () => accessToken,
  onUnauthorized: (message) => {
    accessToken = null;
    if (unauthorizedListener) unauthorizedListener(message);
  },
});

export const authApi = {
  async login({ username, password }) {
    const result = await httpClient.post(
      '/api/v1/auth/login',
      { username: username.trim(), password },
      { skipAuth: true, skipUnauthorizedHandler: true },
    );
    if (
      !result?.accessToken ||
      !result.user?.id ||
      !['SYSTEM_ADMIN', 'STORE_ADMIN', 'CLIENT'].includes(result.user.role)
    ) {
      throw new Error('El servidor devolvió una respuesta de sesión inválida.');
    }
    setAccessToken(result.accessToken);
    return result;
  },

  me() {
    return httpClient.get('/api/v1/auth/me');
  },

  changePassword({ currentPassword, newPassword }) {
    return httpClient.patch('/api/v1/auth/password', { currentPassword, newPassword });
  },

  logout() {
    setAccessToken(null);
  },
};

export const businessTypesApi = {
  list() {
    return httpClient.get('/api/v1/business-types');
  },
};

export const storesApi = {
  list({ status, page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get('/api/v1/stores', { status, page, size, sort });
  },

  get(storeId) {
    return httpClient.get(`/api/v1/stores/${storeId}`);
  },

  create(payload) {
    return httpClient.post('/api/v1/stores', payload);
  },

  update(storeId, payload) {
    return httpClient.put(`/api/v1/stores/${storeId}`, payload);
  },

  deactivate(storeId) {
    return httpClient.patch(`/api/v1/stores/${storeId}/deactivate`);
  },
};

export const accountsApi = {
  list(storeId, { page = 0, size = 20, sort = 'id,asc' } = {}) {
    return httpClient.get(`/api/v1/stores/${storeId}/accounts`, { page, size, sort });
  },

  createClientAccount(storeId, clientId, payload) {
    return httpClient.post(`/api/v1/stores/${storeId}/clients/${clientId}/account`, payload);
  },

  unblock(storeId, accountId) {
    return httpClient.patch(`/api/v1/stores/${storeId}/accounts/${accountId}/unblock`);
  },

  deactivate(storeId, accountId) {
    return httpClient.patch(`/api/v1/stores/${storeId}/accounts/${accountId}/deactivate`);
  },

  resetPassword(storeId, accountId, newPassword) {
    return httpClient.patch(`/api/v1/stores/${storeId}/accounts/${accountId}/password`, {
      newPassword,
    });
  },
};

export const productsApi = {
  list(storeId, { status, page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get(`/api/v1/stores/${storeId}/products`, { status, page, size, sort });
  },

  get(storeId, productId) {
    return httpClient.get(`/api/v1/stores/${storeId}/products/${productId}`);
  },

  create(storeId, payload) {
    return httpClient.post(`/api/v1/stores/${storeId}/products`, payload);
  },

  update(storeId, productId, payload) {
    return httpClient.put(`/api/v1/stores/${storeId}/products/${productId}`, payload);
  },

  deactivate(storeId, productId) {
    return httpClient.patch(`/api/v1/stores/${storeId}/products/${productId}/deactivate`);
  },
};

export const clientsApi = {
  list(storeId, { status, page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get(`/api/v1/stores/${storeId}/clients`, { status, page, size, sort });
  },

  get(storeId, clientId) {
    return httpClient.get(`/api/v1/stores/${storeId}/clients/${clientId}`);
  },

  create(storeId, payload) {
    return httpClient.post(`/api/v1/stores/${storeId}/clients`, payload);
  },

  update(storeId, clientId, payload) {
    return httpClient.put(`/api/v1/stores/${storeId}/clients/${clientId}`, payload);
  },

  deactivate(storeId, clientId) {
    return httpClient.patch(`/api/v1/stores/${storeId}/clients/${clientId}/deactivate`);
  },

  getActiveCondition(storeId, clientId) {
    return httpClient.get(`/api/v1/stores/${storeId}/clients/${clientId}/credit-conditions/active`);
  },

  getConditionHistory(storeId, clientId) {
    return httpClient.get(`/api/v1/stores/${storeId}/clients/${clientId}/credit-conditions`);
  },

  createCondition(storeId, clientId, payload) {
    return httpClient.post(
      `/api/v1/stores/${storeId}/clients/${clientId}/credit-conditions`,
      payload,
    );
  },

  getCreditLine(storeId, clientId) {
    return httpClient.get(`/api/v1/stores/${storeId}/clients/${clientId}/credit-line`);
  },
};

export const purchasesApi = {
  list(storeId, { clientId, page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get(`/api/v1/stores/${storeId}/purchases`, { clientId, page, size, sort });
  },

  get(storeId, purchaseId) {
    return httpClient.get(`/api/v1/stores/${storeId}/purchases/${purchaseId}`);
  },

  create(storeId, payload) {
    return httpClient.post(`/api/v1/stores/${storeId}/purchases`, payload);
  },
};

export const statementsApi = {
  list(storeId, { clientId, page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get(`/api/v1/stores/${storeId}/statements`, { clientId, page, size, sort });
  },

  get(storeId, statementId) {
    return httpClient.get(`/api/v1/stores/${storeId}/statements/${statementId}`);
  },

  generate(storeId, clientId, asOf) {
    const body = asOf ? { asOf } : undefined;
    return httpClient.post(`/api/v1/stores/${storeId}/clients/${clientId}/statements`, body);
  },
};

export const paymentsApi = {
  list(storeId, { clientId, page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get(`/api/v1/stores/${storeId}/payments`, { clientId, page, size, sort });
  },

  get(storeId, paymentId) {
    return httpClient.get(`/api/v1/stores/${storeId}/payments/${paymentId}`);
  },

  pay(storeId, statementId, payload) {
    return httpClient.post(`/api/v1/stores/${storeId}/statements/${statementId}/payments`, payload);
  },
};

export const portalApi = {
  buy({ productId, quantity, modality, installmentCount }) {
    return httpClient.post('/api/v1/me/purchases', {
      modality,
      ...(modality === 'INSTALLMENTS' && { installmentCount }),
      items: [{ productId, quantity }],
    });
  },

  profile() {
    return httpClient.get('/api/v1/me/profile');
  },

  creditCondition() {
    return httpClient.get('/api/v1/me/credit-condition');
  },

  creditLine() {
    return httpClient.get('/api/v1/me/credit-line');
  },

  products({ page = 0, size = 20, sort = 'id,asc' } = {}) {
    return httpClient.get('/api/v1/me/products', { page, size, sort });
  },

  purchases({ page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get('/api/v1/me/purchases', { page, size, sort });
  },

  purchaseDetail(purchaseId) {
    return httpClient.get(`/api/v1/me/purchases/${purchaseId}`);
  },

  statements({ page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get('/api/v1/me/statements', { page, size, sort });
  },

  statementDetail(statementId) {
    return httpClient.get(`/api/v1/me/statements/${statementId}`);
  },

  payments({ page = 0, size = 20, sort = 'id,desc' } = {}) {
    return httpClient.get('/api/v1/me/payments', { page, size, sort });
  },

  paymentDetail(paymentId) {
    return httpClient.get(`/api/v1/me/payments/${paymentId}`);
  },
};

export const auditApi = {
  search({ storeId, action, userId, from, to, page = 0, size = 20 } = {}) {
    return httpClient.get('/api/v1/audit', {
      storeId,
      action,
      userId,
      from,
      to,
      page,
      size,
      sort: ['occurredAt,desc', 'id,desc'],
    });
  },
};
