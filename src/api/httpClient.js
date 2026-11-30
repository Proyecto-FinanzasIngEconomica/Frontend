export class HttpError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.data = data;
  }
}

export function buildQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null && item !== '') {
          search.append(key, String(item));
        }
      }
    } else {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export function createHttpClient({
  baseUrl = '',
  fetchImpl = null,
  timeoutMs = 15000,
  getAccessToken = () => null,
  onUnauthorized = null,
} = {}) {
  async function request(method, path, body, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const transport = fetchImpl || globalThis.fetch;

    try {
      const token = getAccessToken();
      const headers = { Accept: 'application/json' };
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }
      if (token && !options.skipAuth) {
        headers.Authorization = `Bearer ${token}`;
      }

      const response = await transport(`${baseUrl.replace(/\/$/, '')}${path}`, {
        method,
        headers,
        credentials: 'omit',
        signal: controller.signal,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      if (response.status === 204) {
        return null;
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const serverMessage =
          typeof data?.message === 'string' && data.message.trim() ? data.message.trim() : null;

        const fallbackMessages = {
          400: 'Los datos enviados tienen un formato inválido.',
          401: 'Tu sesión expiró o las credenciales no son válidas.',
          403: 'No tienes permisos para realizar esta acción.',
          404: 'El recurso solicitado no existe o no pertenece a tu tienda.',
          420: 'La operación incumple una regla financiera o de negocio.',
          422: 'La operación incumple una regla financiera o de negocio.',
          429: 'Demasiadas solicitudes. Espera un momento e inténtalo nuevamente.',
        };

        if (response.status === 401 && !options.skipUnauthorizedHandler && onUnauthorized) {
          onUnauthorized(serverMessage || fallbackMessages[401]);
        }

        throw new HttpError(
          serverMessage ||
            fallbackMessages[response.status] ||
            'No se pudo completar la solicitud. Inténtalo nuevamente.',
          response.status,
          data,
        );
      }

      return data;
    } catch (error) {
      if (error instanceof HttpError) throw error;
      throw new HttpError(
        error.name === 'AbortError'
          ? 'La solicitud tardó demasiado tiempo. Verifica el estado del servidor.'
          : 'No se pudo conectar con el servidor de CrediFlow.',
        0,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    get: (path, params, options) =>
      request('GET', `${path}${buildQuery(params)}`, undefined, options),
    post: (path, body, options) => request('POST', path, body, options),
    put: (path, body, options) => request('PUT', path, body, options),
    patch: (path, body, options) => request('PATCH', path, body, options),
  };
}
