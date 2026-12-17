import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import type { UserRole, VerificationStatus } from "@yuva-bharath/shared";
import { getSupabaseBrowserClient } from "../lib/supabase";

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:4000/api/v1";

export type AuthorizationState =
  | "INITIALIZING"
  | "SIGNED_OUT"
  | "EMAIL_VERIFICATION_PENDING"
  | "ROLE_REQUIRED"
  | "ONBOARDING_INCOMPLETE"
  | "VERIFICATION_PENDING"
  | "ACTIVE"
  | "REJECTED"
  | "SUSPENDED";

export interface AuthMePayload {
  user: {
    userId: string;
    email: string;
    fullName: string;
    role: UserRole;
    verificationStatus: VerificationStatus;
    preferredLanguage: string;
    stateCode?: string | null;
    districtCode?: string | null;
  };
  profileExists: boolean;
  profile: Record<string, unknown> | null;
  studentProfile: Record<string, unknown> | null;
  organizations: Array<{ member_role: string; organizations: Record<string, unknown> }>;
  jurisdiction: Record<string, unknown> | null;
}

export function getRedirectPathForAuthState(
  state: AuthorizationState,
  role?: UserRole
): string {
  switch (state) {
    case "SIGNED_OUT":
      return "/auth?mode=login";
    case "EMAIL_VERIFICATION_PENDING":
      return "/auth?mode=verify-email";
    case "ROLE_REQUIRED":
    case "ONBOARDING_INCOMPLETE":
      return "/onboarding";
    case "VERIFICATION_PENDING":
    case "ACTIVE":
      return role ? `/portal/${role}` : "/onboarding";
    case "REJECTED":
    case "SUSPENDED":
      return role ? `/portal/${role}` : "/auth";
    default:
      return "/";
  }
}

interface AuthContextValue {
  session: Session | null;
  supabaseUser: User | null;
  me: AuthMePayload | null;
  loading: boolean;
  networkError: string | null;
  authState: AuthorizationState;
  refreshMe: () => Promise<AuthMePayload | null>;
  apiFetch: <T = unknown>(path: string, init?: RequestInit & { timeoutMs?: number }) => Promise<T>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<AuthMePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const inflightMeRef = useRef<Promise<AuthMePayload | null> | null>(null);

  const apiFetch = useCallback(
    async <T = unknown,>(
      path: string,
      init?: RequestInit & { timeoutMs?: number }
    ): Promise<T> => {
      const supabase = getSupabaseBrowserClient();
      const currentSession = supabase ? (await supabase.auth.getSession()).data.session : null;
      const token = currentSession?.access_token ?? session?.access_token;

      const headers = new Headers(init?.headers);
      if (!headers.has("Content-Type") && init?.body) {
        headers.set("Content-Type", "application/json");
      }
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), init?.timeoutMs ?? 12000);

      try {
        const res = await fetch(`${API_BASE_URL}${path}`, {
          ...init,
          headers,
          signal: init?.signal ?? controller.signal
        });
        const json = (await res.json()) as {
          success: boolean;
          data?: T;
          error?: { code?: string; message?: string };
        };
        if (!res.ok || !json.success) {
          throw new Error(json.error?.message ?? `Request failed (${res.status})`);
        }
        return json.data as T;
      } finally {
        clearTimeout(timeout);
      }
    },
    [session?.access_token]
  );

  const refreshMe = useCallback(async (): Promise<AuthMePayload | null> => {
    if (inflightMeRef.current) {
      return inflightMeRef.current;
    }

    const run = (async () => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setMe(null);
        return null;
      }
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        setMe(null);
        return null;
      }
      try {
        setNetworkError(null);
        const payload = await apiFetch<AuthMePayload>("/auth/me");
        setMe(payload);
        return payload;
      } catch (err) {
        // Do not treat temporary network failures as missing accounts
        setNetworkError(err instanceof Error ? err.message : "Connection issue");
        return null;
      } finally {
        inflightMeRef.current = null;
      }
    })();

    inflightMeRef.current = run;
    return run;
  }, [apiFetch]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session) {
        await refreshMe();
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (event === "TOKEN_REFRESHED") {
        setSession(nextSession);
        return;
      }
      setSession(nextSession);
      if (nextSession) {
        await refreshMe();
      } else {
        setMe(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [refreshMe]);

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem("yb_intended_role");
    setSession(null);
    setMe(null);
    setNetworkError(null);
  }, []);

  const authState: AuthorizationState = useMemo(() => {
    if (loading) return "INITIALIZING";
    if (!session || !session.user) return "SIGNED_OUT";
    if (!session.user.email_confirmed_at) return "EMAIL_VERIFICATION_PENDING";
    if (!me || !me.profileExists) return "ROLE_REQUIRED";

    const status = me.user.verificationStatus;
    if (status === "suspended") return "SUSPENDED";
    if (status === "rejected") return "REJECTED";

    if (me.user.role === "student") {
      const cfg = (me.studentProfile?.portfolio_config as Record<string, unknown> | undefined) ?? {};
      if (!cfg.onboardingCompleted) return "ONBOARDING_INCOMPLETE";
      return "ACTIVE";
    }

    if (status === "pending" || status === "under_review") {
      return "VERIFICATION_PENDING";
    }

    return "ACTIVE";
  }, [loading, session, me]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      supabaseUser: session?.user ?? null,
      me,
      loading,
      networkError,
      authState,
      refreshMe,
      apiFetch,
      signOut
    }),
    [session, me, loading, networkError, authState, refreshMe, apiFetch, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
