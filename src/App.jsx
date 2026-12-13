import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ErrorBoundary } from "./components/ui/ErrorBoundary";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LanguageProvider } from "./context/LanguageContext";
import { SubscriptionProvider } from "./context/SubscriptionContext";
import { DirectoryFilterProvider } from "./context/DirectoryFilterContext";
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
import CareerPassportPage from "./pages/student/CareerPassportPage";
import SkillGapPage from "./pages/student/SkillGapPage";
import InterviewSimulatorPage from "./pages/student/InterviewSimulatorPage";

// Directory & Map Pages
import CompanyDirectoryPage from "./pages/directory/CompanyDirectoryPage";
import CompaniesMapPage from "./pages/directory/CompaniesMapPage";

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
import AdminTicketsPage from "./pages/admin/AdminTicketsPage";
import AdminTaxonomiesPage from "./pages/admin/AdminTaxonomiesPage";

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
    <ErrorBoundary>
      <ThemeProvider>
      <AuthProvider>
        <LanguageProvider>
          <SubscriptionProvider>
            <DirectoryFilterProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<RootRedirect />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />

                  {/* Shared Authenticated Directory & Map */}
                  <Route
                    path="/directory"
                    element={
                      <ProtectedRoute allowedRoles={["student", "company", "admin"]}>
                        <DashboardLayout>
                          <CompanyDirectoryPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/map"
                    element={
                      <ProtectedRoute allowedRoles={["student", "company", "admin"]}>
                        <DashboardLayout>
                          <CompaniesMapPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />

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
                    path="/student/career-passport"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <DashboardLayout>
                          <CareerPassportPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/skill-gap"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <DashboardLayout>
                          <SkillGapPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/student/interview-simulator"
                    element={
                      <ProtectedRoute allowedRoles={["student"]}>
                        <DashboardLayout>
                          <InterviewSimulatorPage />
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
                    path="/admin/tickets"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <DashboardLayout>
                          <AdminTicketsPage />
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/taxonomies"
                    element={
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <DashboardLayout>
                          <AdminTaxonomiesPage />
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

                  <Route path="*" element={<RootRedirect />} />
                </Routes>
          </BrowserRouter>
        </DirectoryFilterProvider>
      </SubscriptionProvider>
    </LanguageProvider>
  </AuthProvider>
</ThemeProvider>
</ErrorBoundary>
  );
}
