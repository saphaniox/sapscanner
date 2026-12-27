import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  clearAuthSession,
  fetchAuthConfig,
  fetchCurrentUser,
  fetchPlans,
  getStoredAuthToken,
  loginWithGoogleCredential,
  loginWithPassword,
  signupWithEmail,
  signupWithPhone,
  storeAuthSession,
  type AuthConfig,
  type AuthSession,
  type AuthUser,
  type EmailSignupInput,
  type PasswordLoginInput,
  type PhoneSignupInput,
  type Plan,
} from "@/controllers/auth";

type AuthContextValue = {
  user: AuthUser | null;
  token: string;
  loading: boolean;
  config: AuthConfig | null;
  plans: Plan[];
  isPremium: boolean;
  refresh: () => Promise<void>;
  signIn: (input: PasswordLoginInput) => Promise<void>;
  signUpEmail: (input: EmailSignupInput) => Promise<void>;
  signUpPhone: (input: PhoneSignupInput) => Promise<void>;
  signInGoogle: (credential: string) => Promise<void>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);

  const applySession = useCallback((session: AuthSession) => {
    storeAuthSession(session);
    setToken(session.token);
    setUser(session.user);
  }, []);

  const refresh = useCallback(async () => {
    const stored = getStoredAuthToken();
    setToken(stored);
    if (!stored) {
      setUser(null);
      return;
    }

    try {
      setUser(await fetchCurrentUser(stored));
    } catch (error) {
      if (!(error instanceof ApiError) || ![401, 403].includes(error.status)) return;
      clearAuthSession();
      setToken("");
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.allSettled([fetchAuthConfig(), fetchPlans(), refresh()]).then((results) => {
      if (!mounted) return;
      const [configResult, plansResult] = results;
      if (configResult.status === "fulfilled") setConfig(configResult.value);
      if (plansResult.status === "fulfilled") setPlans(plansResult.value);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [refresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      config,
      plans,
      isPremium: user?.plan === "pro" || user?.plan === "team",
      refresh,
      async signIn(input) {
        applySession(await loginWithPassword(input));
      },
      async signUpEmail(input) {
        applySession(await signupWithEmail(input));
      },
      async signUpPhone(input) {
        applySession(await signupWithPhone(input));
      },
      async signInGoogle(credential) {
        applySession(await loginWithGoogleCredential(credential));
      },
      signOut() {
        clearAuthSession();
        setToken("");
        setUser(null);
      },
    }),
    [applySession, config, loading, plans, refresh, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
