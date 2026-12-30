import i18n from '../i18n';

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = {
    Accept: 'application/json',
    'Accept-Language': i18n.resolvedLanguage || 'en',
  };
  if (method !== 'GET') {
    // Sessions rotate after authentication, so obtain a fresh token for each mutation.
    const csrf = await apiRequest('/csrf');
    headers['X-CSRF-Token'] = csrf.csrf_token;
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(i18n.t('errors.connection'));
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const errors = data?.errors ? Object.values(data.errors).flat().join('. ') : data?.error;
    const error = new Error(errors || i18n.t('errors.requestFailed', { status: response.status }));
    error.status = response.status;
    throw error;
  }
  return data;
}
