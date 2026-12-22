import { Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import DashboardLayout from '../layouts/DashboardLayout';
import OverviewPage from '../pages/dashboard/OverviewPage';
import NewVerificationPage from '../pages/dashboard/NewVerificationPage';
import VerificationHistoryPage from '../pages/dashboard/VerificationHistoryPage';
import VerificationResultPage from '../pages/dashboard/VerificationResultPage';
import TrustReportsPage from '../pages/dashboard/TrustReportsPage';
import ProfilePage from '../pages/dashboard/ProfilePage';
import SettingsPage from '../pages/dashboard/SettingsPage';
import AdminDashboardPage from '../pages/dashboard/AdminDashboardPage';
import PublicVerifyPage from '../pages/PublicVerifyPage';
import AdminRoute from '../components/AdminRoute';
import ProtectedRoute from '../components/ProtectedRoute';
import PublicOnlyRoute from '../components/PublicOnlyRoute';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Landing */}
      <Route path="/" element={<LandingPage />} />

      {/* Authentication UI (redirects to dashboard if already logged in) */}
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Public QR Report Validation */}
      <Route path="/verify/:verificationId" element={<PublicVerifyPage />} />

      {/* Protected Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="new-verification" element={<NewVerificationPage />} />
        <Route path="history" element={<VerificationHistoryPage />} />
        <Route path="evidence/:id/result" element={<VerificationResultPage />} />
        <Route path="reports" element={<TrustReportsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route
          path="admin"
          element={
            <AdminRoute>
              <AdminDashboardPage />
            </AdminRoute>
          }
        />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRoutes;
