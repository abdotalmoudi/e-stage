import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Building2,
  CheckCheck,
  Crown,
  FileCheck2,
  FileText,
  Globe2,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LogOut,
  Mail,
  Map as MapIcon,
  Menu,
  Mic,
  Moon,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  Ticket,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";
import { BrandLogo } from "../ui/BrandLogo";
import { AISupportLauncher } from "../support/AISupportLauncher";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../../services/dataService";

export function DashboardLayout({ children }) {
  const { profile, user, role, signOut } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { lang, setLang, isRtl, t } = useLanguage();
  const { isPremium } = useSubscription();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user?.id) return;
    fetchNotifications(user.id).then(setNotifications);
  }, [user?.id, location.pathname]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const navItems = useMemo(() => {
    if (role === "company") {
      return [
        { to: "/company/dashboard", label: t("nav.overview"), icon: LayoutDashboard },
        { to: "/company/offers", label: t("nav.offers"), icon: Briefcase },
        { to: "/company/applications", label: t("nav.companyApps"), icon: FileText },
        { to: "/company/profile", label: t("nav.companyProfile"), icon: Building2 },
        { to: "/directory", label: t("nav.directory"), icon: Globe2 },
        { to: "/map", label: t("nav.companiesMap"), icon: MapIcon },
        { to: "/support", label: t("nav.support"), icon: HelpCircle },
      ];
    }

    if (role === "admin") {
      return [
        { to: "/admin/dashboard", label: t("nav.overview"), icon: LayoutDashboard },
        { to: "/admin/companies", label: t("nav.verifyCompanies"), icon: ShieldCheck },
        { to: "/admin/users", label: t("nav.users"), icon: Users },
        { to: "/admin/tickets", label: t("nav.tickets"), icon: Ticket },
        { to: "/admin/taxonomies", label: t("nav.taxonomies"), icon: Layers },
        { to: "/admin/offers", label: t("nav.offers"), icon: Briefcase },
        { to: "/directory", label: t("nav.directory"), icon: Globe2 },
        { to: "/map", label: t("nav.companiesMap"), icon: MapIcon },
        { to: "/admin/reports", label: t("nav.reports"), icon: BarChart3 },
        { to: "/support", label: t("nav.support"), icon: HelpCircle },
      ];
    }

    return [
      { to: "/student/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
      { to: "/student/career-passport", label: t("nav.careerPassport"), icon: Award },
      { to: "/student/skill-gap", label: t("nav.skillGap"), icon: Target },
      { to: "/student/interview-simulator", label: t("nav.interviewSim"), icon: Mic },
      { to: "/directory", label: t("nav.directory"), icon: Globe2 },
      { to: "/map", label: t("nav.companiesMap"), icon: MapIcon },
      { to: "/student/matches", label: t("nav.matches"), icon: Sparkles },
      { to: "/student/cv-scanner", label: t("nav.cvScanner"), icon: FileCheck2 },
      { to: "/student/apply", label: t("nav.applyNow"), icon: Send },
      { to: "/student/applications", label: t("nav.applications"), icon: FileText },
      { to: "/student/profile", label: t("nav.profile"), icon: UserCircle },
      { to: "/support", label: t("nav.support"), icon: Bot },
    ];
  }, [role, t]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth", { replace: true });
  };

  const handleNotifClick = async (n) => {
    if (!n.is_read) {
      await markNotificationRead(n.id);
      setNotifications((prev) =>
        prev.map((item) =>
          item.id === n.id ? { ...item, is_read: true } : item
        )
      );
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const handleMarkAllRead = async () => {
    if (!user?.id) return;
    await markAllNotificationsRead(user.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="overflow-y-auto">
        <div className="flex items-center justify-between px-2 py-2">
          <Link to={navItems[0]?.to || "/"} className="focus:outline-none">
            <BrandLogo size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-lavender-100 lg:hidden dark:hover:bg-navy-800"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 px-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {role === "company"
              ? t("nav.companyWorkspace")
              : role === "admin"
              ? t("nav.adminWorkspace")
              : t("nav.studentWorkspace")}
          </p>
        </div>

        <nav className="mt-2 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-glow"
                    : "text-slate-600 hover:bg-lavender-100 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-violet-300"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="mt-4 space-y-3 border-t border-lavender-200/80 pt-3 dark:border-navy-700/80">
        {role === "student" && (
          <div
            className={`rounded-2xl p-3 text-xs ${
              isPremium
                ? "border border-violet-300/70 bg-gradient-to-br from-violet-600/10 to-blue-500/10 dark:border-violet-600/40"
                : "bg-lavender-100/80 dark:bg-navy-850"
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-violet-700 dark:text-violet-300">
              <Crown className="h-4 w-4" />
              <span>{isPremium ? t("nav.premiumActive") : t("nav.standardPlan")}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {isPremium ? t("nav.premiumHint") : t("nav.standardHint")}
            </p>
          </div>
        )}

        <div className="flex items-center gap-3 rounded-2xl bg-lavender-100/60 p-3 dark:bg-navy-850">
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              className="h-9 w-9 shrink-0 rounded-xl object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-xs font-bold text-white">
              {(profile?.full_name || "U").slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-navy-950 dark:text-white">
              {profile?.full_name || "E-STAGE User"}
            </p>
            <p className="truncate text-[11px] capitalize text-slate-500 dark:text-slate-400">
              {role}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title={t("nav.signOut")}
            aria-label={t("nav.signOut")}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-rose-600 dark:hover:bg-navy-800 dark:hover:text-rose-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-lavender-50 text-navy-950 dark:bg-navy-950 dark:text-lavender-50">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-e border-lavender-200/80 bg-white/90 backdrop-blur-md lg:block dark:border-navy-800 dark:bg-navy-900/90">
          <SidebarContent />
        </aside>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-sm lg:hidden"
            >
              <motion.aside
                initial={{ x: isRtl ? 280 : -280 }}
                animate={{ x: 0 }}
                exit={{ x: isRtl ? 280 : -280 }}
                transition={{ type: "spring", stiffness: 320, damping: 32 }}
                onClick={(e) => e.stopPropagation()}
                className="h-full w-72 bg-white shadow-2xl dark:bg-navy-900"
              >
                <SidebarContent />
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 border-b border-lavender-200/80 bg-white/80 backdrop-blur-md dark:border-navy-800 dark:bg-navy-900/80">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open menu"
                  className="rounded-xl border border-lavender-200 p-2 text-slate-600 hover:bg-lavender-100 lg:hidden dark:border-navy-700 dark:text-slate-300 dark:hover:bg-navy-800"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="hidden sm:block">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t("nav.welcomeBack")}{" "}
                    <span className="font-semibold text-navy-950 dark:text-white">
                      {profile?.full_name || user?.email}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Language Switcher (FR / AR / EN) */}
                <div
                  role="group"
                  aria-label={t("common.language")}
                  className="flex items-center rounded-xl border border-lavender-200 bg-white p-0.5 text-[11px] font-bold dark:border-navy-700 dark:bg-navy-850"
                >
                  {[
                    { code: "fr", label: "FR" },
                    { code: "ar", label: "AR" },
                    { code: "en", label: "EN" },
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLang(item.code)}
                      className={`rounded-lg px-2 py-1 transition ${
                        lang === item.code
                          ? "bg-violet-600 text-white"
                          : "text-slate-500 hover:text-navy-950 dark:text-slate-300"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle color theme"
                  className="rounded-xl border border-lavender-200 bg-white p-2 text-slate-600 transition hover:bg-lavender-100 dark:border-navy-700 dark:bg-navy-850 dark:text-lavender-200 dark:hover:bg-navy-800"
                >
                  {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>

                {/* Notifications Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((o) => !o)}
                    aria-label={t("nav.notifications")}
                    className="relative rounded-xl border border-lavender-200 bg-white p-2 text-slate-600 transition hover:bg-lavender-100 dark:border-navy-700 dark:bg-navy-850 dark:text-lavender-200 dark:hover:bg-navy-800"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {notifOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.97 }}
                        className="absolute end-0 mt-2 w-80 overflow-hidden rounded-2xl border border-lavender-200 bg-white shadow-2xl dark:border-navy-700 dark:bg-navy-900"
                      >
                        <div className="flex items-center justify-between border-b border-lavender-200 px-4 py-3 dark:border-navy-800">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {t("nav.notifications")}
                          </span>
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={handleMarkAllRead}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-300"
                            >
                              <CheckCheck className="h-3.5 w-3.5" />
                              {t("nav.markAllRead")}
                            </button>
                          )}
                        </div>
                        <div className="max-h-80 divide-y divide-lavender-100 overflow-y-auto dark:divide-navy-800">
                          {notifications.length === 0 ? (
                            <p className="p-5 text-center text-xs text-slate-500 dark:text-slate-400">
                              {t("nav.noNotifications")}
                            </p>
                          ) : (
                            notifications.map((n) => (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => handleNotifClick(n)}
                                className={`block w-full px-4 py-3 text-start transition hover:bg-lavender-50 dark:hover:bg-navy-850 ${
                                  !n.is_read
                                    ? "bg-violet-50/70 dark:bg-violet-950/25"
                                    : ""
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-semibold text-navy-950 dark:text-white">
                                    {n.title}
                                  </p>
                                  {!n.is_read && (
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-600" />
                                  )}
                                </div>
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                  {n.message}
                                </p>
                              </button>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{t("nav.signOut")}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Page Content */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              {children}
            </motion.div>
          </main>

          <footer className="border-t border-lavender-200/80 px-6 py-4 text-center text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
            <span>© 2026 E-STAGE Morocco · Official Platform Support: </span>
            <a
              href={OFFICIAL_SUPPORT_MAILTO}
              className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
            >
              <Mail className="h-3 w-3" />
              {OFFICIAL_SUPPORT_EMAIL}
            </a>
          </footer>
        </div>
      </div>

      <AISupportLauncher />
    </div>
  );
}
