import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  Moon,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useLanguage } from "../../context/LanguageContext";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";
import { isGoogleAuthEnabled, isSupabaseConfigured } from "../../lib/supabase";
import { BrandLogo } from "../../components/ui/BrandLogo";
import { AuthIllustration } from "../../components/ui/AuthIllustration";
import { Modal } from "../../components/ui/Primitives";
import { getHomePathForRole } from "../../components/layout/ProtectedRoute";

export default function AuthPage() {
  const {
    isAuthenticated,
    role,
    loading: authLoading,
    signIn,
    signUp,
    signInWithGoogle,
    resetPassword,
    resendVerification,
  } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // login | register | forgot | verify
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const [loginForm, setLoginForm] = useState(() => ({
    email: localStorage.getItem("estage_remembered_email") || "",
    password: "",
    rememberMe: Boolean(localStorage.getItem("estage_remembered_email")),
  }));

  const [regForm, setRegForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    accountType: "student",
    acceptTerms: false,
  });

  const [forgotEmail, setForgotEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (!authLoading && isAuthenticated && role) {
      navigate(getHomePathForRole(role), { replace: true });
    }
  }, [authLoading, isAuthenticated, role, navigate]);

  const clearFeedback = () => {
    setErrorMsg("");
    setSuccessMsg("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    clearFeedback();

    if (!/^\S+@\S+\.\S+$/.test(loginForm.email.trim())) {
      return setErrorMsg("Please enter a valid email address.");
    }
    if (loginForm.password.length < 6) {
      return setErrorMsg("Password must be at least 6 characters.");
    }

    setSubmitting(true);
    const { error, profile } = await signIn({
      email: loginForm.email,
      password: loginForm.password,
    });
    setSubmitting(false);

    if (error) {
      if (error.message?.toLowerCase().includes("email not confirmed")) {
        setPendingEmail(loginForm.email.trim());
        setMode("verify");
        setErrorMsg(
          "Your email address is not verified yet. Please check your inbox or resend the verification email below."
        );
        return;
      }
      return setErrorMsg(error.message || "Unable to sign in.");
    }

    if (loginForm.rememberMe) {
      localStorage.setItem("estage_remembered_email", loginForm.email.trim());
    } else {
      localStorage.removeItem("estage_remembered_email");
    }

    navigate(getHomePathForRole(profile?.role || "student"), {
      replace: true,
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    clearFeedback();

    if (regForm.fullName.trim().length < 2) {
      return setErrorMsg("Please enter your full name or company name.");
    }
    if (!/^\S+@\S+\.\S+$/.test(regForm.email.trim())) {
      return setErrorMsg("Please enter a valid email address.");
    }
    if (regForm.phone.replace(/\D/g, "").length < 9) {
      return setErrorMsg("Please enter a valid phone number (e.g. +212 6 00 00 00 00).");
    }
    if (regForm.password.length < 8) {
      return setErrorMsg("Password must be at least 8 characters long.");
    }
    if (regForm.password !== regForm.confirmPassword) {
      return setErrorMsg("Passwords do not match.");
    }
    if (!regForm.acceptTerms) {
      return setErrorMsg("You must accept the Terms and Conditions to continue.");
    }

    setSubmitting(true);
    const { error, needsEmailConfirmation, data } = await signUp({
      fullName: regForm.fullName,
      email: regForm.email,
      phone: regForm.phone,
      password: regForm.password,
      role: regForm.accountType,
    });
    setSubmitting(false);

    if (error) {
      return setErrorMsg(error.message || "Registration failed.");
    }

    if (needsEmailConfirmation) {
      setPendingEmail(regForm.email.trim());
      setMode("verify");
      setSuccessMsg(
        "Account created! We sent a verification link to your email address."
      );
      return;
    }

    if (data?.session) {
      navigate(getHomePathForRole(regForm.accountType), { replace: true });
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    clearFeedback();

    if (!/^\S+@\S+\.\S+$/.test(forgotEmail.trim())) {
      return setErrorMsg("Enter the email address associated with your account.");
    }

    setSubmitting(true);
    const { error } = await resetPassword(forgotEmail);
    setSubmitting(false);

    if (error) {
      return setErrorMsg(error.message || "Could not send password reset email.");
    }
    setSuccessMsg(
      `Password reset instructions have been sent to ${forgotEmail.trim()}.`
    );
  };

  const handleResendVerification = async () => {
    if (!pendingEmail) return;
    clearFeedback();
    setSubmitting(true);
    const { error } = await resendVerification(pendingEmail);
    setSubmitting(false);
    if (error) {
      return setErrorMsg(error.message || "Could not resend verification email.");
    }
    setSuccessMsg(`Verification link resent to ${pendingEmail}.`);
  };

  const handleGoogle = async () => {
    clearFeedback();
    setSubmitting(true);
    const { error } = await signInWithGoogle();
    setSubmitting(false);
    if (error) {
      setErrorMsg(
        error.message ||
          "Google sign-in is not available right now. Check Supabase OAuth configuration."
      );
    }
  };

  const passwordStrength = (() => {
    const p = regForm.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s += 1;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s += 1;
    if (/\d/.test(p)) s += 1;
    if (/[^A-Za-z0-9]/.test(p)) s += 1;
    return s;
  })();

  return (
    <div className="min-h-screen bg-lavender-50 dark:bg-navy-950 lg:grid lg:grid-cols-2">
      {/* LEFT SPLIT: BRAND & ILLUSTRATION */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-800 via-violet-700 to-navy-950 p-10 text-white lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-violet-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center justify-between">
          <BrandLogo size="md" showTagline light />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-lavender-100 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            Morocco Internship Platform
          </span>
        </div>

        <div className="relative z-10 my-auto py-8">
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-3xl font-extrabold leading-tight xl:text-4xl"
          >
            Connect your academic talent with Morocco&apos;s top employers.
          </motion.h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-lavender-100/90 xl:text-base">
            Upload your PDF CV for real structural analysis, compute transparent
            skill-based company matches, and track PFE, technical, and summer
            internship applications in one workspace.
          </p>

          <div className="mt-8">
            <AuthIllustration />
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-5 text-xs text-lavender-200/80">
          <span>PFE · Technical · Summer · Observation</span>
          <span>Directed by Abdessamad Talmoudi</span>
        </div>
      </div>

      {/* RIGHT SPLIT: AUTHENTICATION CARD */}
      <div className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-8 lg:px-12 xl:px-16">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandLogo size="sm" />
          </div>
          <div className="ms-auto flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-lavender-200 bg-white p-0.5 text-[11px] font-bold dark:border-navy-700 dark:bg-navy-850">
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
                      : "text-slate-500 dark:text-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="estage-btn-secondary !px-3 !py-2 text-xs"
            >
              {dark ? (
                <>
                  <Sun className="h-4 w-4" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Form Container */}
        <div className="mx-auto my-auto w-full max-w-md py-6">
          {!isSupabaseConfigured && (
            <div className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-bold">Supabase Configuration Required</p>
              <p className="mt-1 leading-relaxed">
                Copy <code className="font-mono font-semibold">.env.example</code> to{" "}
                <code className="font-mono font-semibold">.env</code>, add{" "}
                <code className="font-mono">VITE_SUPABASE_URL</code> and{" "}
                <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, and run{" "}
                <code className="font-mono">supabase/migrations/001_initial_schema.sql</code>{" "}
                to enable live authentication and persistence.
              </p>
            </div>
          )}

          <div className="estage-card p-6 sm:p-8">
            {/* Mode Switcher Tabs for Login / Sign Up */}
            {(mode === "login" || mode === "register") && (
              <div className="grid grid-cols-2 rounded-xl bg-lavender-100 p-1 dark:bg-navy-850">
                {[
                  { id: "login", label: "Sign In" },
                  { id: "register", label: "Create Account" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      clearFeedback();
                      setMode(tab.id);
                    }}
                    className={`rounded-lg py-2 text-sm font-semibold transition-all ${
                      mode === tab.id
                        ? "bg-white text-violet-700 shadow-sm dark:bg-navy-900 dark:text-violet-300"
                        : "text-slate-600 hover:text-navy-950 dark:text-slate-400 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            {/* Feedback Alerts */}
            <AnimatePresence mode="wait">
              {errorMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </motion.div>
              )}

              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{successMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* LOGIN FORM */}
            {mode === "login" && (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
                    Welcome back
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Sign in to access your personalized E-Stage dashboard.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@university.ma"
                      value={loginForm.email}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, email: e.target.value })
                      }
                      className="estage-input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={loginForm.password}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, password: e.target.value })
                      }
                      className="estage-input pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-violet-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-slate-600 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={loginForm.rememberMe}
                      onChange={(e) =>
                        setLoginForm({
                          ...loginForm,
                          rememberMe: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-lavender-300 accent-violet-600"
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      clearFeedback();
                      setForgotEmail(loginForm.email);
                      setMode("forgot");
                    }}
                    className="font-semibold text-violet-600 hover:text-violet-700 dark:text-violet-300"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="estage-btn-primary w-full py-3"
                >
                  {submitting ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                {isGoogleAuthEnabled && (
                  <>
                    <div className="relative my-3 flex items-center justify-center">
                      <div className="w-full border-t border-lavender-200 dark:border-navy-700" />
                      <span className="bg-white px-3 text-xs text-slate-400 dark:bg-navy-900">
                        or
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleGoogle}
                      className="estage-btn-secondary w-full"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24">
                        <path
                          fill="#EA4335"
                          d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.2 8.9 5 12 5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.3 14.7c-.2-.8-.4-1.6-.4-2.7s.2-1.9.4-2.7L1.6 6.4C.6 8.3 0 10.1 0 12s.6 3.7 1.6 5.6l3.7-2.9z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c3.2 0 6-1.1 8-2.9l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.9C3.5 20.4 7.4 23 12 23z"
                        />
                      </svg>
                      <span>Continue with Google</span>
                    </button>
                  </>
                )}
              </form>
            )}

            {/* REGISTRATION FORM */}
            {mode === "register" && (
              <form onSubmit={handleRegister} className="mt-6 space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
                    Create your account
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Join E-Stage as a student or Moroccan recruiter.
                  </p>
                </div>

                {/* Role selector */}
                <div>
                  <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Account Type
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      {
                        id: "student",
                        label: "Student",
                        sub: "Seeking internship",
                        icon: GraduationCap,
                      },
                      {
                        id: "company",
                        label: "Company",
                        sub: "Recruiter / HR",
                        icon: Building2,
                      },
                    ].map(({ id, label, sub, icon: Icon }) => {
                      const active = regForm.accountType === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            setRegForm({ ...regForm, accountType: id })
                          }
                          className={`flex items-center gap-2.5 rounded-xl border-2 p-3 text-left transition ${
                            active
                              ? "border-violet-600 bg-violet-50/80 dark:border-violet-400 dark:bg-violet-950/35"
                              : "border-lavender-200 hover:border-violet-300 dark:border-navy-700"
                          }`}
                        >
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                              active
                                ? "bg-violet-600 text-white"
                                : "bg-lavender-100 text-slate-600 dark:bg-navy-800 dark:text-slate-300"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-navy-950 dark:text-white">
                              {label}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {sub}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {regForm.accountType === "company"
                      ? "Company / Recruiter Name"
                      : "Full Name"}
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder={
                        regForm.accountType === "company"
                          ? "Atlas Tech Morocco"
                          : "Salma El Amrani"
                      }
                      value={regForm.fullName}
                      onChange={(e) =>
                        setRegForm({ ...regForm, fullName: e.target.value })
                      }
                      className="estage-input pl-10"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="you@domain.ma"
                        value={regForm.email}
                        onChange={(e) =>
                          setRegForm({ ...regForm, email: e.target.value })
                        }
                        className="estage-input pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="tel"
                        required
                        placeholder="+212 6 12 34 56 78"
                        value={regForm.phone}
                        onChange={(e) =>
                          setRegForm({ ...regForm, phone: e.target.value })
                        }
                        className="estage-input pl-10"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="Minimum 8 characters"
                      value={regForm.password}
                      onChange={(e) =>
                        setRegForm({ ...regForm, password: e.target.value })
                      }
                      className="estage-input pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-violet-600"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {regForm.password && (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {[1, 2, 3, 4].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-1 flex-1 rounded-full transition ${
                            passwordStrength >= lvl
                              ? passwordStrength >= 3
                                ? "bg-emerald-500"
                                : "bg-amber-500"
                              : "bg-lavender-200 dark:bg-navy-700"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type={showConfirm ? "text" : "password"}
                      required
                      placeholder="Repeat your password"
                      value={regForm.confirmPassword}
                      onChange={(e) =>
                        setRegForm({
                          ...regForm,
                          confirmPassword: e.target.value,
                        })
                      }
                      className="estage-input pl-10 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((s) => !s)}
                      className="absolute right-3 top-2.5 rounded-lg p-1 text-slate-400 hover:text-violet-600"
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={regForm.acceptTerms}
                    onChange={(e) =>
                      setRegForm({ ...regForm, acceptTerms: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-lavender-300 accent-violet-600"
                  />
                  <span>
                    I accept the{" "}
                    <button
                      type="button"
                      onClick={() => setShowTermsModal(true)}
                      className="font-semibold text-violet-600 underline hover:text-violet-700 dark:text-violet-300"
                    >
                      Terms & Conditions
                    </button>{" "}
                    and privacy guidelines for student/recruiter data.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="estage-btn-primary w-full py-3"
                >
                  {submitting ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  ) : (
                    <>
                      <span>Create Account</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD */}
            {mode === "forgot" && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">
                  <KeyRound className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-extrabold text-navy-950 dark:text-white">
                    Reset your password
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    We will send a secure password recovery link to your email.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Account Email
                  </label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@domain.ma"
                    className="estage-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="estage-btn-primary w-full py-3"
                >
                  {submitting ? "Sending..." : "Send Reset Link"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setMode("login");
                  }}
                  className="estage-btn-ghost w-full text-xs"
                >
                  Back to Sign In
                </button>
              </form>
            )}

            {/* EMAIL VERIFICATION PENDING */}
            {mode === "verify" && (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <h2 className="font-display text-xl font-extrabold text-navy-950 dark:text-white">
                  Verify your email address
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Click the verification link sent to{" "}
                  <span className="font-semibold text-navy-950 dark:text-white">
                    {pendingEmail}
                  </span>{" "}
                  to activate your account and sign in.
                </p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleResendVerification}
                  className="estage-btn-secondary w-full"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Resend Verification Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearFeedback();
                    setMode("login");
                  }}
                  className="estage-btn-primary w-full"
                >
                  Return to Sign In
                </button>
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Protected platform · Support:{" "}
          <a href={OFFICIAL_SUPPORT_MAILTO} className="font-semibold text-violet-600 underline dark:text-violet-300">
            {OFFICIAL_SUPPORT_EMAIL}
          </a>
        </p>
      </div>

      {/* Terms Modal */}
      <Modal
        open={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        title="E-Stage Terms & Privacy Summary"
        subtitle="How your profile, CV, and application data are used"
      >
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <p>
            1. <strong>Purpose:</strong> E-Stage connects university students in
            Morocco with verified companies and reference organizations for PFE,
            technical, summer, and observation internships.
          </p>
          <p>
            2. <strong>CV & Profile Privacy:</strong> Your uploaded PDF CV is
            stored securely and only accessible to you and the specific
            companies to which you submit an application.
          </p>
          <p>
            3. <strong>Authentic Data:</strong> Users agree to upload genuine
            CVs and provide accurate academic or recruitment information.
          </p>
        </div>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setRegForm((r) => ({ ...r, acceptTerms: true }));
              setShowTermsModal(false);
            }}
            className="estage-btn-primary"
          >
            Accept & Close
          </button>
        </div>
      </Modal>
    </div>
  );
}
