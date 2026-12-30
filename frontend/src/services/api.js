import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import i18n from '../i18n';

// Shared HTTP client for every request to the Rails API.
//
// Authentication is a server-side session stored in an httpOnly cookie
// (_tamagotchi_session). The browser sends it automatically; JavaScript never
// sees it. Requests that change data must also carry a CSRF token, which Rails
// gives us from GET /api/csrf.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // send the session cookie
  headers: { Accept: 'application/json' },
});

// ---------- CSRF ----------
const SAFE_METHODS = ['get', 'head', 'options'];
let csrfToken = null;
let csrfRequest = null; // shared promise, so parallel requests fetch the token once

async function getCsrfToken() {
  if (csrfToken) return csrfToken;
  if (!csrfRequest) {
    csrfRequest = api
      .get('/csrf')
      .then(({ data }) => {
        csrfToken = data.csrf_token;
        return csrfToken;
      })
      .finally(() => {
        csrfRequest = null;
      });
  }
  return csrfRequest;
}

// Rails ties the CSRF token to the session. Login, signup and logout call
// reset_session on the server, so the old token must be thrown away.
export function resetCsrfToken() {
  csrfToken = null;
}

api.interceptors.request.use(async (config) => {
  config.headers['Accept-Language'] = i18n.resolvedLanguage || 'en';

  const method = (config.method || 'get').toLowerCase();
  if (!SAFE_METHODS.includes(method)) {
    config.headers['X-CSRF-Token'] = await getCsrfToken();
  }
  return config;
});

// ---------- 401 handling ----------

// What to do when the session has expired. Defaults to a full page redirect;
// the router can replace it with a soft navigate():
//   setUnauthorizedHandler(() => navigate('/login', { replace: true }))
export const PUBLIC_PATHS = ['/', '/login', '/signup', '/privacy', '/terms'];
const AUTH_ENDPOINTS = ['/auth/login', '/auth/signup', '/auth/logout', '/auth/me', '/csrf'];

// Defaults to a full page redirect. AuthBootstrap replaces it with a router
// navigation to /login and records the previous location.
let onUnauthorized = () => {
  if (!PUBLIC_PATHS.includes(window.location.pathname)) {
    window.location.assign('/login');
  }
};

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Retry explicit CSRF errors, plus legacy responses without structured errors.
function isCsrfFailure(error) {
  const data = error.response?.data;
  return (
    error.response?.status === 422 &&
    (data?.code === 'invalid_csrf_token' ||
      !(data && typeof data === 'object' && 'errors' in data))
  );
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    const status = response?.status;

    // Stale CSRF token (e.g. the session was reset in another tab):
    // fetch a fresh one and retry the request once.
    if (config && isCsrfFailure(error) && !config._csrfRetried) {
      config._csrfRetried = true;
      resetCsrfToken();
      return api(config);
    }

    // On the auth endpoints a 401 is an expected answer, not an expired
    // session: GET /auth/me = "nobody is logged in", POST /auth/login =
    // "wrong username or password". The caller handles those itself.
    const isAuthEndpoint = AUTH_ENDPOINTS.includes(config?.url);

    if (status === 401 && !isAuthEndpoint) {
      resetCsrfToken();
      useAuthStore.getState().clearUser();
      onUnauthorized();
    }

    return Promise.reject(error);
  },
);

// ---------- Errors for the UI ----------

// Turns any API error into something a form can show:
//   { message: 'Invalid username or password', fields: { email: ['...'] } }
export function getApiError(error) {
  const data = error?.response?.data;

  if (!error?.response) {
    return {
      message: 'errors.connection',
      fields: {},
    };
  }
  if (data && typeof data === 'object') {
    if (data.errors && typeof data.errors === 'object') {
      return {
        message: 'errors.invalidFields',
        fields: data.errors,
      };
    }
    if (typeof data.error === 'string') {
      return { message: data.error, fields: {} };
    }
  }
  return { message: 'errors.generic', fields: {} };
}
