import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [latestCv, setLatestCv] = useState(null);
  const [loading, setLoading] = useState(true);

  const currentUserIdRef = useRef(null);

  const loadAccountData = useCallback(async (authUser) => {
    if (!supabase || !authUser) {
      setProfile(null);
      setStudentProfile(null);
      setCompanyProfile(null);
      setLatestCv(null);
      return null;
    }

    let prof = null;
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", authUser.id)
        .maybeSingle();

      prof = data || null;

      if (!prof && !error) {
        const metaRole =
          authUser.user_metadata?.role === "company" ? "company" : "student";
        const fallbackName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split("@")[0] ||
          "User";

        const { data: inserted } = await supabase
          .from("profiles")
          .upsert({
            id: authUser.id,
            email: authUser.email,
            full_name: fallbackName,
            phone: authUser.user_metadata?.phone || "",
            role: metaRole,
          })
          .select("*")
          .maybeSingle();

        prof = inserted || {
          id: authUser.id,
          email: authUser.email,
          full_name: fallbackName,
          phone: authUser.user_metadata?.phone || "",
          role: metaRole,
          is_active: true,
        };

        if (metaRole === "student") {
          await supabase
            .from("student_profiles")
            .upsert({ id: authUser.id }, { onConflict: "id" });
        } else if (metaRole === "company") {
          await supabase.from("companies").upsert(
            {
              owner_id: authUser.id,
              name: fallbackName,
              slug:
                fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, "-") +
                "-" +
                authUser.id.slice(0, 6),
              description: "",
              industry: "IT & Software Development",
              city: "Casablanca",
            },
            { onConflict: "owner_id" }
          );
        }
      }
    } catch (err) {
      console.warn("Failed to load profile:", err);
    }

    if (!prof) {
      const safeMetaRole =
        authUser.user_metadata?.role === "company" ? "company" : "student";
      prof = {
        id: authUser.id,
        email: authUser.email,
        full_name:
          authUser.user_metadata?.full_name ||
          authUser.email?.split("@")[0] ||
          "User",
        role: safeMetaRole,
        is_active: true,
      };
    }

    setProfile(prof);

    try {
      if (prof?.role === "student") {
        const [{ data: sp }, { data: cv }] = await Promise.all([
          supabase
            .from("student_profiles")
            .select("*")
            .eq("id", authUser.id)
            .maybeSingle(),
          supabase
            .from("cv_analyses")
            .select("*")
            .eq("student_id", authUser.id)
            .eq("is_valid_cv", true)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);
        setStudentProfile(sp || null);
        setLatestCv(cv || null);
        setCompanyProfile(null);
      } else if (prof?.role === "company") {
        const { data: cp } = await supabase
          .from("companies")
          .select("*")
          .eq("owner_id", authUser.id)
          .maybeSingle();
        setCompanyProfile(cp || null);
        setStudentProfile(null);
        setLatestCv(null);
      } else {
        setStudentProfile(null);
        setCompanyProfile(null);
        setLatestCv(null);
      }
    } catch (err) {
      console.warn("Failed to load role workspace data:", err);
    }

    return prof;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        const currentSession = data?.session || null;
        if (currentSession?.user) {
          currentUserIdRef.current = currentSession.user.id;
          await loadAccountData(currentSession.user);
        }
        if (!active) return;
        setSession(currentSession);
        setUser(currentSession?.user || null);
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange(
      async (event, nextSession) => {
        if (!active) return;

        if (nextSession?.user) {
          const isNewUser = currentUserIdRef.current !== nextSession.user.id;
          currentUserIdRef.current = nextSession.user.id;

          // Only show full-page loading when signing in with a new user, not on token refresh / window focus
          if (isNewUser && !currentUserIdRef.current) {
            setLoading(true);
          }

          setSession(nextSession);
          setUser((prev) => (prev?.id === nextSession.user.id ? prev : nextSession.user));

          // Refresh profile silently in background on TOKEN_REFRESHED
          if (event !== "TOKEN_REFRESHED" || isNewUser) {
            await loadAccountData(nextSession.user);
          }

          if (active) setLoading(false);
        } else if (event === "SIGNED_OUT") {
          currentUserIdRef.current = null;
          setSession(null);
          setUser(null);
          setProfile(null);
          setStudentProfile(null);
          setCompanyProfile(null);
          setLatestCv(null);
          setLoading(false);
        }
      }
    );

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadAccountData]);

  const signIn = async ({ email, password }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          "Supabase is not configured. Copy .env.example to .env and add your Supabase URL and anon key."
        ),
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) return { error };

    const loadedProfile = data.user ? await loadAccountData(data.user) : null;
    if (loadedProfile && loadedProfile.is_active === false) {
      await supabase.auth.signOut();
      return {
        error: new Error(
          "This account has been deactivated by an administrator. Please contact E-STAGE Support (yourfuturewithestage@gmail.com)."
        ),
      };
    }

    if (data.user) currentUserIdRef.current = data.user.id;
    setSession(data.session || null);
    setUser(data.user || null);
    return { data, profile: loadedProfile };
  };

  const signUp = async ({ fullName, email, phone, password, role }) => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          "Supabase is not configured. Copy .env.example to .env and add your Supabase URL and anon key."
        ),
      };
    }

    const safeRole = role === "company" ? "company" : "student";
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          role: safeRole,
        },
      },
    });

    if (error) return { error };

    const needsEmailConfirmation = Boolean(data.user && !data.session);
    if (data.session?.user) {
      currentUserIdRef.current = data.session.user.id;
      await loadAccountData(data.session.user);
      setSession(data.session);
      setUser(data.session.user);
    }

    return { data, needsEmailConfirmation };
  };

  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: new Error(
          "Supabase is not configured. Please configure .env first."
        ),
      };
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth`,
      },
    });

    return { data, error };
  };

  const resendVerification = async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error("Supabase is not configured.") };
    }
    return supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth`,
      },
    });
  };

  const resetPassword = async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error("Supabase is not configured.") };
    }
    return supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
  };

  const updatePassword = async (newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      return { error: new Error("Supabase is not configured.") };
    }
    return supabase.auth.updateUser({ password: newPassword });
  };

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    currentUserIdRef.current = null;
    setSession(null);
    setUser(null);
    setProfile(null);
    setStudentProfile(null);
    setCompanyProfile(null);
    setLatestCv(null);
  };

  const refreshAccountData = useCallback(async () => {
    if (user) {
      return loadAccountData(user);
    }
    return null;
  }, [user, loadAccountData]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        studentProfile,
        companyProfile,
        latestCv,
        loading,
        isAuthenticated: Boolean(user && session),
        role: profile?.role || null,
        signIn,
        signUp,
        signInWithGoogle,
        resendVerification,
        resetPassword,
        updatePassword,
        signOut,
        refreshAccountData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}