import { Component } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CloudOff, FileQuestion, Lock, RefreshCw, ServerCrash, ShieldAlert } from 'lucide-react';
import { Button, cx } from './ui';

/**
 * The single source of truth for how errors look across the app:
 *  - StatusPage:    full-page states (404, 403, crash)
 *  - ErrorState:    a section/page whose data failed to load (with Retry)
 *  - Alert (ui.jsx): inline, form-level validation messages
 *  - Toasts:        failures of one-off actions (delete, save from a table row…)
 */

const PRESETS = {
  0: { icon: CloudOff, title: 'You appear to be offline' },
  401: { icon: Lock, title: 'Please sign in' },
  403: { icon: ShieldAlert, title: 'Access denied' },
  404: { icon: FileQuestion, title: 'Not found' },
  408: { icon: CloudOff, title: 'Request timed out' },
  429: { icon: AlertTriangle, title: 'Slow down a little' },
  500: { icon: ServerCrash, title: 'Something went wrong' },
  502: { icon: CloudOff, title: 'Server unreachable' },
};

const presetFor = (status, code) => {
  if (code === 'UNREACHABLE') return PRESETS[502];
  return PRESETS[status] ?? (status >= 500 ? PRESETS[500] : { icon: AlertTriangle, title: 'Something went wrong' });
};

export function StatusPage({ code, title, message, action, fullScreen = true }) {
  const preset = presetFor(code);
  const Icon = preset.icon;
  return (
    <div className={cx('flex flex-col items-center justify-center px-4 py-16 text-center', fullScreen && 'min-h-screen')}>
      <span className="rounded-2xl bg-brand-50 p-4 text-brand-700">
        <Icon className="size-10" aria-hidden />
      </span>
      {code ? <p className="mt-5 text-sm font-semibold tracking-widest text-brand-700">ERROR {code}</p> : null}
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">{title ?? preset.title}</h1>
      {message && <p className="mt-2 max-w-md text-slate-500">{message}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>
    </div>
  );
}

/** Data-loading failure for a page or card. Pass the ApiError from useApi and its reload(). */
export function ErrorState({ error, onRetry, className, compact }) {
  if (!error) return null;
  const preset = presetFor(error.status, error.code);
  const Icon = preset.icon;
  return (
    <div
      role="alert"
      className={cx(
        'flex flex-col items-center rounded-xl border border-red-200 bg-red-50/60 text-center',
        compact ? 'px-4 py-5' : 'px-6 py-10',
        className,
      )}
    >
      <Icon className={cx('text-red-500', compact ? 'size-6' : 'size-9')} aria-hidden />
      <p className="mt-3 font-semibold text-slate-900">{preset.title}</p>
      <p className="mt-1 max-w-md text-sm text-slate-600">{error.message}</p>
      {onRetry && error.status !== 403 && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="size-4" /> Try again
        </Button>
      )}
    </div>
  );
}

export function NotFoundPage() {
  return (
    <StatusPage
      code={404}
      title="Page not found"
      message="The page you are looking for doesn't exist or has moved."
      action={<Link to="/" className="rounded-lg bg-brand-700 px-5 py-2.5 font-medium text-white hover:bg-brand-800">Go home</Link>}
    />
  );
}

export function ForbiddenPage({ home }) {
  return (
    <StatusPage
      code={403}
      title="Access denied"
      message="Your account does not have permission to open this page."
      action={<Link to={home} className="rounded-lg bg-brand-700 px-5 py-2.5 font-medium text-white hover:bg-brand-800">Back to my dashboard</Link>}
    />
  );
}

/** Catches render crashes anywhere below it and shows the standard error page. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI crashed:', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    // A failed lazy-load after a new deployment means the old chunk is gone → a reload fixes it.
    const chunkError = /Loading chunk|dynamically imported module|Importing a module script failed/i.test(
      String(this.state.error?.message),
    );
    return (
      <StatusPage
        code={500}
        title={chunkError ? 'A new version is available' : 'Something went wrong'}
        message={
          chunkError
            ? 'The app was updated while this page was open. Reload to get the latest version.'
            : 'An unexpected error occurred while showing this page. Reloading usually fixes it.'
        }
        action={
          <>
            <Button onClick={() => window.location.reload()}>
              <RefreshCw className="size-4" /> Reload page
            </Button>
            <Button variant="secondary" onClick={() => window.location.assign('/')}>Go home</Button>
          </>
        }
      />
    );
  }
}
