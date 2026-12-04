import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { SubscriptionProvider } from "./context/SubscriptionContext";
import {
  ProtectedRoute,
  getHomePathForRole,
} from "./components/layout/ProtectedRoute";
import { DashboardLayout } from "./components/layout/DashboardLayout";

// Auth Pages
import AuthPage from "./pages/auth/AuthPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";

// Student Pages
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentProfile from "./pages/student/StudentProfile";
import CVScannerPage from "./pages/student/CVScannerPage";
import MatchesPage from "./pages/student/MatchesPage";
import CompanyDetailPage from "./pages/student/CompanyDetailPage";
import ApplyPage from "./pages/student/ApplyPage";
import ApplicationsPage from "./pages/student/ApplicationsPage";

// Company Pages
import CompanyDashboard from "./pages/company/CompanyDashboard";
import CompanyProfilePage from "./pages/company/CompanyProfilePage";
import CompanyOffersPage from "./pages/company/CompanyOffersPage";
import CompanyApplicationsPage from "./pages/company/CompanyApplicationsPage";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCompaniesPage from "./pages/admin/AdminCompaniesPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminOffersPage from "./pages/admin/AdminOffersPage";
import AdminReportsPage from "./pages/admin/AdminReportsPage";

// Support Page
import SupportPage from "./pages/support/SupportPage";

function RootRedirect() {
  const { loading, isAuthenticated, role } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  return <Navigate to={getHomePathForRole(role)} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SubscriptionProvider>
          <BrowserRouter>
            <Routes>
              {/* First page visitors see is Authentication */}
              <Route path="/" element={<RootRedirect />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Student Protected Routes */}
              <Route
                path="/student/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardLayout>
                      <StudentDashboard />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/profile"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardLayout>
                      <StudentProfile />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/cv-scanner"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardLayout>
                      <CVScannerPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/matches"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardLayout>
                      <MatchesPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/companies/:id"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardLayout>
                      <CompanyDetailPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/apply"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardLayout>
                      <ApplyPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/student/applications"
                element={
                  <ProtectedRoute allowedRoles={["student"]}>
                    <DashboardLayout>
                      <ApplicationsPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />

              {/* Company Protected Routes */}
              <Route
                path="/company/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["company"]}>
                    <DashboardLayout>
                      <CompanyDashboard />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/company/profile"
                element={
                  <ProtectedRoute allowedRoles={["company"]}>
                    <DashboardLayout>
                      <CompanyProfilePage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/company/offers"
                element={
                  <ProtectedRoute allowedRoles={["company"]}>
                    <DashboardLayout>
                      <CompanyOffersPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/company/applications"
                element={
                  <ProtectedRoute allowedRoles={["company"]}>
                    <DashboardLayout>
                      <CompanyApplicationsPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />

              {/* Admin Protected Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <DashboardLayout>
                      <AdminDashboard />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/companies"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <DashboardLayout>
                      <AdminCompaniesPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <DashboardLayout>
                      <AdminUsersPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/offers"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <DashboardLayout>
                      <AdminOffersPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/reports"
                element={
                  <ProtectedRoute allowedRoles={["admin"]}>
                    <DashboardLayout>
                      <AdminReportsPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />

              {/* Authenticated Support Route */}
              <Route
                path="/support"
                element={
                  <ProtectedRoute allowedRoles={["student", "company", "admin"]}>
                    <DashboardLayout>
                      <SupportPage />
                    </DashboardLayout>
                  </ProtectedRoute>
                }
              />

              {/* Catch-all */}
              <Route path="*" element={<RootRedirect />} />
            </Routes>
          </BrowserRouter>
        </SubscriptionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
