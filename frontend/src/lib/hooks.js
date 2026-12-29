import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';

/** Fetch `path` on mount / when it changes. Returns { data, error, loading, reload, setData }. */
export function useApi(path, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: Boolean(path && enabled) });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!path || !enabled) return undefined;
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api
      .get(path, { signal: ctrl.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((s) => ({ ...s, error, loading: false }));
      });
    return () => ctrl.abort();
  }, [path, enabled, tick]);

  const setData = useCallback((fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })), []);
  return { ...state, reload, setData };
}

/**
 * Paginated fetch: appends limit/offset to `path` and exposes { offset, setOffset, limit }.
 * If a page becomes empty (e.g. its last row was deleted), it steps back one page.
 */
export function usePagedApi(path, limit = 25) {
  const [offset, setOffset] = useState(0);
  const sep = path.includes('?') ? '&' : '?';
  const res = useApi(`${path}${sep}limit=${limit}&offset=${offset}`);
  const count = (res.data?.items ?? res.data?.batches)?.length;
  useEffect(() => {
    if (res.data && count === 0 && offset > 0) setOffset(Math.max(0, offset - limit));
  }, [res.data, count, offset, limit]);
  return { ...res, offset, setOffset, limit };
}

/** Re-render every `ms` and return the current time (for countdowns). */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Form helper: values, field errors from ApiError, and a submit wrapper. */
export function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const mounted = useRef(true);
  // Re-arm on every mount: React StrictMode (dev) mounts → unmounts → re-mounts, and a guard that
  // only ever flips to false would leave the form stuck "submitting" and swallow errors forever.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const bind = (name, { type } = {}) => ({
    name,
    value: type === 'checkbox' ? undefined : (values[name] ?? ''),
    checked: type === 'checkbox' ? Boolean(values[name]) : undefined,
    onChange: (e) => {
      const v = type === 'checkbox' ? e.target.checked : e.target.value;
      setValues((s) => ({ ...s, [name]: v }));
      if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
    },
    error: errors[name],
  });

  const submit = (fn) => async (e) => {
    e?.preventDefault();
    setSubmitting(true);
    setFormError('');
    setErrors({});
    try {
      await fn(values);
    } catch (err) {
      if (mounted.current) {
        setErrors(err.fields ?? {});
        setFormError(err.message ?? 'Something went wrong');
      }
    } finally {
      if (mounted.current) setSubmitting(false);
    }
  };

  return { values, setValues, errors, setErrors, bind, submit, submitting, formError, setFormError };
}
