let csrfToken = '';

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export class ApiError extends Error {
  constructor(message, status = 0, code = 'error') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (!['GET', 'HEAD'].includes(method) && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se o backend PHP está em execução.',
      0,
      'network',
    );
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event('basic:unauthorized'));
    }

    const code = data?.error?.code || 'error';
    if (code === 'guild_not_activated' || code === 'module_not_in_plan') {
      window.dispatchEvent(new Event('basic:access-changed'));
    }

    const message = data?.error?.message || `Erro inesperado (HTTP ${response.status}).`;
    throw new ApiError(message, response.status, code);
  }

  return data;
}

export const apiGet = (path) => api(path, { method: 'GET' });
export const apiPost = (path, body = {}) => api(path, { method: 'POST', body });
export const apiPut = (path, body = {}) => api(path, { method: 'PUT', body });
export const apiDelete = (path) => api(path, { method: 'DELETE' });

export async function logoutRequest() {
  let response;
  try {
    response = await fetch('/auth/logout', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      credentials: 'include',
    });
  } catch {
    return;
  }

  if (response.status === 401) {
    window.dispatchEvent(new Event('basic:unauthorized'));
  }
}
