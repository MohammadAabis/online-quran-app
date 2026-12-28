import { Bell, BookMarked, CalendarCheck, LayoutDashboard, Library, Receipt, UserCog } from 'lucide-react';
import AppShell from './AppShell';

const NAV = [
  { to: '/dashboard', label: 'My class', icon: LayoutDashboard, end: true },
  { to: '/dashboard/progress', label: 'Lesson progress', icon: BookMarked },
  { to: '/dashboard/attendance', label: 'Attendance', icon: CalendarCheck },
  { to: '/dashboard/resources', label: 'Library', icon: Library },
  { to: '/dashboard/fees', label: 'Fees', icon: Receipt },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/account', label: 'Account', icon: UserCog },
];

export default function StudentLayout() {
  return <AppShell nav={NAV} home="/dashboard" />;
}
