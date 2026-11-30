import test from 'node:test';
import assert from 'node:assert/strict';
import { buildQuery, createHttpClient, HttpError } from '../src/api/httpClient.js';

test('buildQuery omite valores vacíos y repite arreglos', () => {
  const qs = buildQuery({
    status: 'ACTIVE',
    clientId: '',
    userId: null,
    page: 0,
    sort: ['occurredAt,desc', 'id,desc'],
  });
  assert.equal(qs, '?status=ACTIVE&page=0&sort=occurredAt%2Cdesc&sort=id%2Cdesc');
  assert.equal(buildQuery({}), '');
});

test('createHttpClient maneja 204 No Content y adjunta Bearer token', async () => {
  const calls = [];
  const client = createHttpClient({
    baseUrl: 'http://localhost:8080',
    getAccessToken: () => 'jwt-123',
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return new Response(null, { status: 204 });
    },
  });

  const result = await client.patch('/api/v1/auth/password', {
    currentPassword: 'a',
    newPassword: 'b',
  });
  assert.equal(result, null);
  assert.equal(calls[0].url, 'http://localhost:8080/api/v1/auth/password');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer jwt-123');
});

test('createHttpClient propaga el mensaje del servidor en errores 420 y notifica 401', async () => {
  let unauthorizedMsg = '';
  const client = createHttpClient({
    onUnauthorized: (msg) => {
      unauthorizedMsg = msg;
    },
    fetchImpl: async (url) => {
      if (url.includes('/purchases')) {
        return new Response(JSON.stringify({ message: 'Línea de crédito insuficiente' }), {
          status: 420,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ message: 'Token expirado' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  await assert.rejects(
    () => client.post('/api/v1/stores/1/purchases', {}),
    (err) =>
      err instanceof HttpError &&
      err.status === 420 &&
      err.message === 'Línea de crédito insuficiente',
  );

  await assert.rejects(
    () => client.get('/api/v1/auth/me'),
    (err) => err instanceof HttpError && err.status === 401 && err.message === 'Token expirado',
  );
  assert.equal(unauthorizedMsg, 'Token expirado');
});
