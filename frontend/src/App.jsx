import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from './context/AuthContext';
import { Spinner } from './components/ui';
import { ErrorBoundary, ForbiddenPage } from './components/ErrorViews';
import PublicLayout from './layouts/PublicLayout';
import StudentLayout from './layouts/StudentLayout';
import Landing from './pages/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import NotFound from './pages/NotFound';
import StudentDashboard from './pages/student/Dashboard';
import StudentProgress from './pages/student/Progress';
import StudentAttendance from './pages/student/Attendance';
import StudentResources from './pages/student/Resources';
import StudentFees from './pages/student/Fees';
import Account from './pages/Account';
import NotificationsPage from './pages/Notifications';

// Staff area is code-split so students never download it.
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminOverview = lazy(() => import('./pages/admin/Overview'));
const AdminStudents = lazy(() => import('./pages/admin/Students'));
const AdminAttendance = lazy(() => import('./pages/admin/Attendance'));
const AdminBatches = lazy(() => import('./pages/admin/Batches'));
const AdminResources = lazy(() => import('./pages/admin/Resources'));
const AdminFees = lazy(() => import('./pages/admin/Fees'));
const AdminStaff = lazy(() => import('./pages/admin/Staff'));

/**
 * Route guard. Signed-out visitors go to /login (and come back afterwards); a signed-in user
 * whose role isn't allowed gets a 403 page. Typing another role's URL never shows its UI.
 * (The API enforces the same rules server-side; this is the UI half.)
 */
function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner className="min-h-screen" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (roles && !roles.includes(user.role)) return <ForbiddenPage home={homeFor(user)} />;
  return children;
}

function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner className="min-h-screen" />;
  if (user) return <Navigate to={homeFor(user)} replace />;
  return children;
}

/** Pages shared by admins and teachers; each role mounts them under its own base path. */
const staffPages = (
  <>
    <Route index element={<AdminOverview />} />
    <Route path="students" element={<AdminStudents />} />
    <Route path="attendance" element={<AdminAttendance />} />
    <Route path="resources" element={<AdminResources />} />
    <Route path="notifications" element={<NotificationsPage />} />
    <Route path="account" element={<Account />} />
  </>
);

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<Spinner className="min-h-screen" />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<Landing />} />
            <Route path="login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="register" element={<GuestOnly><Register /></GuestOnly>} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
          </Route>

          <Route
            path="dashboard"
            element={
              <RequireAuth roles={['student']}>
                <StudentLayout />
              </RequireAuth>
            }
          >
            <Route index element={<StudentDashboard />} />
            <Route path="progress" element={<StudentProgress />} />
            <Route path="attendance" element={<StudentAttendance />} />
            <Route path="resources" element={<StudentResources />} />
            <Route path="fees" element={<StudentFees />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="account" element={<Account />} />
          </Route>

          {/* Administrators only */}
          <Route
            path="admin"
            element={
              <RequireAuth roles={['admin']}>
                <AdminLayout />
              </RequireAuth>
            }
          >
            {staffPages}
            <Route path="batches" element={<AdminBatches />} />
            <Route path="fees" element={<AdminFees />} />
            <Route path="staff" element={<AdminStaff />} />
          </Route>

          {/* Teachers only: no batches/fees/staff routes exist here at all */}
          <Route
            path="teacher"
            element={
              <RequireAuth roles={['teacher']}>
                <AdminLayout />
              </RequireAuth>
            }
          >
            {staffPages}
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
