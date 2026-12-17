import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, AlertCircle } from "lucide-react";
import { getSupabaseBrowserClient } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const { refreshMe } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function finalize() {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        if (active) setError("Authentication service is not configured.");
        return;
      }

      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !data.session) {
        if (active) setError("Unable to complete authentication. Please sign in again.");
        return;
      }

      const me = await refreshMe();
      if (!active) return;

      if (!me || !me.profileExists) {
        navigate("/onboarding", { replace: true });
        return;
      }

      navigate(`/portal/${me.user.role}`, { replace: true });
    }

    void finalize();
    return () => {
      active = false;
    };
  }, [navigate, refreshMe]);

  if (error) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-900/60 dark:bg-slate-900">
        <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
          Authentication Error
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{error}</p>
        <button
          type="button"
          onClick={() => navigate("/auth", { replace: true })}
          className="mt-5 rounded-xl bg-[#1E40AF] px-4 py-2 text-sm font-semibold text-white"
        >
          Return to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <Loader2 className="h-8 w-8 animate-spin text-[#1E40AF]" />
      <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-200">
        Completing secure sign-in...
      </p>
    </div>
  );
}
