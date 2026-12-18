import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import GuestRoute from '../components/auth/GuestRoute.jsx';
import ProtectedRoute from '../components/auth/ProtectedRoute.jsx';
import MainLayout from '../components/layout/MainLayout.jsx';
import { ROLES } from '../constants/roles.js';
import HomePage from '../pages/HomePage.jsx';

const SmartMapPage = lazy(() => import('../pages/SmartMapPage.jsx'));
const SystemStatusPage = lazy(() => import('../pages/SystemStatusPage.jsx'));
const UnauthorizedPage = lazy(() => import('../pages/UnauthorizedPage.jsx'));
const LoginPage = lazy(() => import('../pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/RegisterPage.jsx'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.jsx'));
const DriverDashboardPage = lazy(() => import('../pages/dashboards/DriverDashboardPage.jsx'));
const ProviderDashboardPage = lazy(() => import('../pages/dashboards/ProviderDashboardPage.jsx'));
const AdminDashboardPage = lazy(() => import('../pages/dashboards/AdminDashboardPage.jsx'));
const AuthorityDashboardPage = lazy(() => import('../pages/dashboards/AuthorityDashboardPage.jsx'));

function PageFallback() {
  return (
    <div className="flex min-h-[55vh] items-center justify-center px-4">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-medium text-slate-700 shadow-xs">
        <Loader2 className="h-4 w-4 animate-spin text-emerald-600" aria-hidden="true" />
        <span>Loading ParkSmart Nagpur view...</span>
      </div>
    </div>
  );
}

export default function AppRouter() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<SmartMapPage />} />
          <Route path="/status" element={<SystemStatusPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.DRIVER]} />}>
            <Route path="/dashboard/driver" element={<DriverDashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.PARKING_PROVIDER]} />}>
            <Route path="/dashboard/provider" element={<ProviderDashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.ADMIN]} />}>
            <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[ROLES.TRAFFIC_AUTHORITY]} />}>
            <Route path="/dashboard/authority" element={<AuthorityDashboardPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
