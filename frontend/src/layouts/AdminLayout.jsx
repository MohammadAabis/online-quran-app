import { Bell, CalendarCheck, Clock, LayoutDashboard, Library, Receipt, ShieldCheck, UserCog, Users } from 'lucide-react';
import AppShell from './AppShell';
import { useAuth } from '../context/AuthContext';

// Admins live under /admin, teachers under /teacher. Admin-only pages are never linked
// (or routed) for teachers.
const NAV = [
  { path: '', label: 'Overview', icon: LayoutDashboard, end: true },
  { path: '/students', label: 'Students', icon: Users },
  { path: '/attendance', label: 'Attendance', icon: CalendarCheck },
  { path: '/batches', label: 'Batches & timings', icon: Clock, admin: true },
  { path: '/fees', label: 'Fees', icon: Receipt, admin: true },
  { path: '/resources', label: 'Library', icon: Library },
  { path: '/staff', label: 'Staff', icon: ShieldCheck, admin: true },
  { path: '/notifications', label: 'Notifications', icon: Bell },
  { path: '/account', label: 'Account', icon: UserCog },
];

export default function AdminLayout() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const base = isAdmin ? '/admin' : '/teacher';
  const nav = NAV.filter((n) => isAdmin || !n.admin).map((n) => ({ ...n, to: `${base}${n.path}` }));
  return <AppShell nav={nav} home={base} badge={isAdmin ? 'Administrator' : 'Teacher'} />;
}
