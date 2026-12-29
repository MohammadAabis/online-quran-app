/**
 * Thin fetch wrapper. Auth is an httpOnly cookie (never readable by JS), and every request
 * carries X-Requested-With, which the API requires on state-changing calls as CSRF defence.
 *
 * Every failure, whether network, timeout, proxy or API, becomes an ApiError with a
 * human-readable message, so the UI can show errors the same way everywhere.
 */
const TIMEOUT_MS = 20_000;

const FALLBACK_MESSAGES = {
  0: 'Could not reach the server. Check your internet connection and try again.',
  400: 'The request was not valid. Please check your input.',
  401: 'Please sign in to continue.',
  403: 'You do not have permission to do this.',
  404: 'We could not find what you were looking for.',
  408: 'The server took too long to respond. Please try again.',
  409: 'This conflicts with existing data. Refresh and try again.',
  413: 'That request is too large.',
  429: 'Too many attempts. Please wait a few minutes and try again.',
  500: 'Something went wrong on our side. Please try again.',
  502: 'The server is not reachable right now. Please try again in a moment.',
  503: 'The service is temporarily unavailable. Please try again in a moment.',
  504: 'The server took too long to respond. Please try again.',
};

export function messageForStatus(status) {
  return FALLBACK_MESSAGES[status] ?? (status >= 500 ? FALLBACK_MESSAGES[500] : 'Request failed. Please try again.');
}

export class ApiError extends Error {
  constructor(status, body) {
    // A 500 with no JSON body means a proxy/gateway error (e.g. the API process is down),
    // so treat it as "server unreachable" rather than a generic failure.
    const unreachable = status >= 500 && !body;
    super(body?.error?.message ?? messageForStatus(unreachable ? 502 : status));
    this.name = 'ApiError';
    this.status = status;
    this.code = body?.error?.code ?? (status === 0 ? 'NETWORK' : unreachable ? 'UNREACHABLE' : undefined);
    this.fields = body?.error?.fields ?? {};
  }
}

const listeners = new Set();
/** Subscribe to 401s (session expired) so the app can redirect to login. */
export const onUnauthorized = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

async function request(method, path, body, { signal } = {}) {
  // Combine the caller's abort signal (component unmount) with our own timeout.
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, TIMEOUT_MS);
  const onCallerAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener('abort', onCallerAbort, { once: true });
  }

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: ctrl.signal,
    });
  } catch (err) {
    if (timedOut) throw new ApiError(408, null);
    if (err.name === 'AbortError') throw err; // caller cancelled: not an error to show
    throw new ApiError(0, null);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onCallerAbort);
  }

  if (res.status === 204) return null;
  const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/me')) {
      listeners.forEach((fn) => fn());
    }
    throw new ApiError(res.status, data);
  }
  return data;
}

export const api = {
  get: (p, opts) => request('GET', p, undefined, opts),
  post: (p, b = {}, opts) => request('POST', p, b, opts),
  put: (p, b = {}, opts) => request('PUT', p, b, opts),
  patch: (p, b = {}, opts) => request('PATCH', p, b, opts),
  del: (p, opts) => request('DELETE', p, undefined, opts),
};

export const qs = (params) => {
  const s = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') s.set(k, v);
  });
  const str = s.toString();
  return str ? `?${str}` : '';
};
