import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { BrandLogo } from "../ui/BrandLogo";

export function getHomePathForRole(role) {
  if (role === "company") return "/company/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/student/dashboard";
}

export function ProtectedRoute({ allowedRoles, children }) {
  const { loading, isAuthenticated, role } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  if (loading || (isAuthenticated && !role)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-lavender-50 dark:bg-navy-950">
        <BrandLogo size="lg" />
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-violet-300 border-t-violet-600" />
          {t("common.loadingWorkspace")}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace state={{ from: location }} />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const target = getHomePathForRole(role);
    if (target !== location.pathname) {
      return <Navigate to={target} replace />;
    }
  }

  return children;
}
