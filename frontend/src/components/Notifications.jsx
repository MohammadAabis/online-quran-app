import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightLeft, Bell, BellRing, CalendarCheck, CheckCheck, Receipt, Sparkles, UserPlus, Video } from 'lucide-react';
import { Button, cx } from './ui';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useJoinClass } from '../lib/join';
import { browserTimezone, fmtDay, fmtTimeZone } from '../lib/time';

const KIND = {
  class_link: { icon: Video, tone: 'bg-emerald-100 text-emerald-700' },
  class_reminder: { icon: BellRing, tone: 'bg-emerald-100 text-emerald-700' },
  class_assigned: { icon: CalendarCheck, tone: 'bg-sky-100 text-sky-700' },
  batch_changed: { icon: ArrowRightLeft, tone: 'bg-sky-100 text-sky-700' },
  welcome: { icon: Sparkles, tone: 'bg-amber-100 text-amber-700' },
  fee_reminder: { icon: Receipt, tone: 'bg-red-100 text-red-700' },
  new_registration: { icon: UserPlus, tone: 'bg-amber-100 text-amber-700' },
};

/** "just now", "5 min ago", "3 h ago", else a date. */
export function timeAgo(iso) {
  const diff = (Date.now() - Date.parse(iso)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 7 * 86_400) return `${Math.floor(diff / 86_400)} d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** "Today, 3:00 PM GMT+5" style label for a class notice, in the user's own (profile) time zone. */
export function classWhen(n, tz = browserTimezone()) {
  if (!n.startsAt) return null;
  const today = fmtDay(new Date().toISOString(), tz);
  const day = fmtDay(n.startsAt, tz);
  return `${day === today ? 'Today' : day}, ${fmtTimeZone(n.startsAt, tz)}`;
}

export function JoinButton({ size = 'sm', className, children = 'Join class' }) {
  const { join, joining } = useJoinClass();
  return (
    <Button size={size} onClick={(e) => { e.stopPropagation(); join(); }} loading={joining} className={className}>
      <Video className="size-4" /> {children}
    </Button>
  );
}

/** One row: used by the bell menu and the notifications page. */
export function NotificationItem({ n, onOpen, compact, actions }) {
  const k = KIND[n.kind] ?? { icon: Bell, tone: 'bg-slate-100 text-slate-600' };
  const Icon = k.icon;
  const { user } = useAuth();
  const when = classWhen(n, user?.timezone || undefined);
  return (
    <div
      className={cx('flex gap-3 px-4 py-3', !n.read && 'bg-brand-50/60', onOpen && 'cursor-pointer hover:bg-slate-50')}
      onClick={onOpen}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onKeyDown={onOpen ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onOpen()) : undefined}
    >
      <span className={cx('mt-0.5 h-fit shrink-0 rounded-lg p-2', k.tone)}><Icon className="size-4" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <p className={cx('flex-1 text-sm text-slate-900', !n.read && 'font-semibold')}>{n.title}</p>
          {!n.read && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
        </div>
        <p className={cx('mt-0.5 text-sm text-slate-600', compact && 'line-clamp-2')}>{n.body}</p>
        {when && (
          <p className="mt-1 text-xs font-medium text-slate-700">
            {n.batchName ? `${n.batchName} · ` : ''}{when} (your time)
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
          {n.canJoin && <JoinButton />}
          {actions}
        </div>
      </div>
    </div>
  );
}

/** Bell with unread badge and a dropdown of the latest notifications. */
export function NotificationBell({ home, className }) {
  const { items, unread, markRead, markAllRead, loaded } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openItem = (n) => {
    markRead(n);
    setOpen(false);
    if (n.linkPath) navigate(n.linkPath);
  };

  return (
    <div ref={ref} className={cx('relative', className)}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100"
        aria-label={unread ? `Notifications (${unread} unread)` : 'Notifications'}
        aria-expanded={open}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] leading-5 font-semibold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-semibold text-slate-900">Notifications</p>
            {unread > 0 && (
              <button onClick={markAllRead} className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                <CheckCheck className="size-3.5" /> Mark all as read
              </button>
            )}
          </div>
          <div className="max-h-[60vh] divide-y divide-slate-100 overflow-y-auto">
            {!loaded ? (
              <p className="px-4 py-6 text-center text-sm text-slate-500">Loading…</p>
            ) : items.length ? (
              items.map((n) => <NotificationItem key={n.id} n={n} compact onOpen={() => openItem(n)} />)
            ) : (
              <p className="px-4 py-8 text-center text-sm text-slate-500">You have no notifications yet.</p>
            )}
          </div>
          <Link
            to={`${home}/notifications`}
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 px-4 py-2.5 text-center text-sm font-medium text-brand-700 hover:bg-slate-50"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
