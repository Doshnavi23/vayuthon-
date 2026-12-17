import { useMemo, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User
} from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";
import { BrandLogo } from "../../components/ui/BrandLogo";

type AuthMode = "login" | "register" | "forgot" | "reset" | "verify-email";

function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-teal-500" };
  return { score: 4, label: "Strong", color: "bg-emerald-600" };
}

export function AuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshMe } = useAuth();

  const initialMode = (searchParams.get("mode") as AuthMode | null) ?? "login";
  const [mode, setMode] = useState<AuthMode>(
    ["login", "register", "forgot", "reset", "verify-email"].includes(initialMode)
      ? initialMode
      : "login"
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberSession, setRememberSession] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  async function handleGoogleLogin() {
    setError(null);
    setSuccess(null);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is currently unavailable.");
      return;
    }
    setLoading(true);
    try {
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { access_type: "offline", prompt: "consent" }
        }
      });
      if (oauthError) {
        if (oauthError.message.toLowerCase().includes("unsupported provider")) {
          setError(
            "Google Sign-In is not enabled yet. Please sign in with your email and password below."
          );
          setLoading(false);
          return;
        }
        throw oauthError;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start Google sign-in.");
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Authentication service is currently unavailable.");
      return;
    }

    if (mode === "login") {
      if (!email.trim() || !password) {
        setError("Please enter both your email address and password.");
        return;
      }
      setLoading(true);
      try {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (signInError) {
          if (signInError.message.toLowerCase().includes("email not confirmed")) {
            setMode("verify-email");
            setError("Please verify your email address before signing in.");
            return;
          }
          throw signInError;
        }
        if (data.session) {
          const mePayload = await refreshMe();
          if (!mePayload || !mePayload.profileExists) {
            navigate("/onboarding", { replace: true });
            return;
          }
          navigate(`/portal/${mePayload.user.role}`, { replace: true });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Invalid email or password.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "register") {
      if (fullName.trim().length < 2) {
        setError("Please enter your full name.");
        return;
      }
      if (!email.trim()) {
        setError("Please enter a valid email address.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      setLoading(true);
      try {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            data: { full_name: fullName.trim() }
          }
        });
        if (signUpError) throw signUpError;

        if (data.user && data.user.identities && data.user.identities.length === 0) {
          setError("An account with this email already exists. Please sign in instead.");
          return;
        }

        if (data.session) {
          await refreshMe();
          navigate("/onboarding", { replace: true });
        } else {
          setMode("verify-email");
          setSuccess(
            "Account created. Please check your inbox and click the verification link to continue."
          );
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to create account.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "forgot") {
      if (!email.trim()) {
        setError("Please enter your registered email address.");
        return;
      }
      setLoading(true);
      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth?mode=reset`
        });
        if (resetError) throw resetError;
        setSuccess("Password recovery instructions have been sent to your email.");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to send recovery email.");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === "reset") {
      if (password.length < 8) {
        setError("New password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setLoading(true);
      try {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        setSuccess("Your password has been updated. You can now sign in.");
        setMode("login");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to update password.");
      } finally {
        setLoading(false);
      }
    }
  }

  async function handleResendVerification() {
    if (!email.trim()) {
      setError("Please enter your email address above to resend verification.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
      });
      if (resendError) throw resendError;
      setSuccess("Verification email resent. Please check your inbox.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend verification email.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="flex flex-col justify-between bg-[#0B1F3A] p-8 text-white lg:col-span-5 lg:p-10">
        <div>
          <div className="mb-4">
            <BrandLogo size="md" />
          </div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-teal-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Career Ecosystem
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">YUVA BHARATH</h1>
          <p className="mt-2 text-sm text-blue-100/90">
            From Student Potential to Real Opportunities
          </p>

          <div className="mt-8 space-y-4 text-sm text-slate-200">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
              <span>AI Career Digital Twin &amp; verified skill credentials</span>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
              <span>Unified access for Students, Recruiters, Colleges &amp; Mentors</span>
            </div>
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
              <span>Privacy-first, role-isolated institutional security</span>
            </div>
          </div>
        </div>

        <p className="mt-10 text-xs text-slate-400">
          Protected by enterprise-grade session encryption and role-based access control.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="p-6 sm:p-10 lg:col-span-7">
        <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
              setSuccess(null);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              mode === "login"
                ? "bg-[#1E40AF] text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
              setSuccess(null);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              mode === "register"
                ? "bg-[#1E40AF] text-white"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {mode === "verify-email" ? (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              Verify your email address
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              We sent a verification link to your email. Click the link to activate your account
              and continue to role selection.
            </p>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1E40AF] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleResendVerification}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E40AF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Resend Verification Email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === "register" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#1E40AF] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>
            )}

            {mode !== "reset" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@institution.edu"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none focus:border-[#1E40AF] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>
            )}

            {mode !== "forgot" && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  {mode === "reset" ? "New Password" : "Password"}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none focus:border-[#1E40AF] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {(mode === "register" || mode === "reset") && password.length > 0 && (
                  <div className="mt-2">
                    <div className="flex h-1.5 gap-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      {[1, 2, 3, 4].map((step) => (
                        <div
                          key={step}
                          className={`flex-1 transition-all ${
                            step <= strength.score ? strength.color : "bg-transparent"
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Password strength: <span className="font-medium">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {(mode === "register" || mode === "reset") && (
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#1E40AF] dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            )}

            {mode === "login" && (
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={rememberSession}
                    onChange={(e) => setRememberSession(e.target.checked)}
                    className="rounded border-slate-300 text-[#1E40AF]"
                  />
                  Remember session
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setError(null);
                    setSuccess(null);
                  }}
                  className="font-medium text-[#1E40AF] hover:underline dark:text-teal-400"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E40AF] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
            >
              {loading ? "Please wait..." : mode === "login" ? "Sign In" : mode === "register" ? "Create Account" : mode === "forgot" ? "Send Recovery Link" : "Update Password"}
              <ArrowRight className="h-4 w-4" />
            </button>

            {(mode === "login" || mode === "register") && (
              <>
                <div className="relative my-4 flex items-center justify-center">
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  <span className="bg-white px-3 text-xs text-slate-400 dark:bg-slate-900">
                    OR
                  </span>
                  <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Continue with Google
                </button>
              </>
            )}

            {mode === "forgot" && (
              <button
                type="button"
                onClick={() => setMode("login")}
                className="w-full text-center text-xs font-medium text-slate-600 hover:underline dark:text-slate-300"
              >
                Back to Sign In
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
