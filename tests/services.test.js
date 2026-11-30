import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditApi,
  authApi,
  clientsApi,
  getAccessToken,
  paymentsApi,
  portalApi,
  productsApi,
  purchasesApi,
  setAccessToken,
  statementsApi,
  storesApi,
} from '../src/api/services.js';

test('authApi.login almacena el JWT en memoria y authApi.logout lo limpia', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, '/api/v1/auth/login');
    assert.equal(init.method, 'POST');
    return new Response(
      JSON.stringify({
        accessToken: 'token-abc',
        tokenType: 'Bearer',
        expiresAt: '2026-12-01T12:00:00Z',
        user: { id: 1, username: 'admin', role: 'SYSTEM_ADMIN', storeId: null, clientId: null },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  };

  try {
    setAccessToken(null);
    const res = await authApi.login({ username: ' admin ', password: 'Password1' });
    assert.equal(res.user.role, 'SYSTEM_ADMIN');
    assert.equal(getAccessToken(), 'token-abc');
    authApi.logout();
    assert.equal(getAccessToken(), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('los servicios API construyen exactamente las rutas del backend', async () => {
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify({ content: [] }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await storesApi.list({ status: 'ACTIVE', page: 0, size: 20 });
    await productsApi.deactivate(3, 9);
    await clientsApi.getCreditLine(3, 5);
    await purchasesApi.create(3, {
      clientId: 5,
      modality: 'END_OF_MONTH',
      items: [{ productId: 9, quantity: 2 }],
    });
    await statementsApi.generate(3, 5, '2026-10-21T09:00:00');
    await paymentsApi.pay(3, 12, { amount: 107.22 });
    await portalApi.creditCondition();
    await auditApi.search({ storeId: 3, action: 'LOGIN', page: 1 });

    assert.equal(requests[0].url, '/api/v1/stores?status=ACTIVE&page=0&size=20&sort=id%2Cdesc');
    assert.equal(requests[1].url, '/api/v1/stores/3/products/9/deactivate');
    assert.equal(requests[1].method, 'PATCH');
    assert.equal(requests[2].url, '/api/v1/stores/3/clients/5/credit-line');
    assert.equal(requests[3].url, '/api/v1/stores/3/purchases');
    assert.equal(requests[4].url, '/api/v1/stores/3/clients/5/statements');
    assert.deepEqual(requests[4].body, { asOf: '2026-10-21T09:00:00' });
    assert.equal(requests[5].url, '/api/v1/stores/3/statements/12/payments');
    assert.equal(requests[6].url, '/api/v1/me/credit-condition');
    assert.match(requests[7].url, /^\/api\/v1\/audit\?storeId=3&action=LOGIN&page=1/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
