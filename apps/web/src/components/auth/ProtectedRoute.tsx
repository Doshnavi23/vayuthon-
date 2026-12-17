import type { ReactNode } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AlertTriangle, Ban, Loader2, ShieldAlert } from "lucide-react";
import type { UserRole } from "@yuva-bharath/shared";
import { useAuth } from "../../context/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: UserRole;
  allowIncompleteOnboarding?: boolean;
}

export function ProtectedRoute({
  children,
  requiredRole,
  allowIncompleteOnboarding = false
}: ProtectedRouteProps) {
  const navigate = useNavigate();
  const { loading, authState, me, signOut } = useAuth();

  if (authState === "INITIALIZING" || loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#1E40AF]" />
      </div>
    );
  }

  if (authState === "SIGNED_OUT") {
    return <Navigate to="/auth?mode=login" replace />;
  }

  if (authState === "EMAIL_VERIFICATION_PENDING") {
    return <Navigate to="/auth?mode=verify-email" replace />;
  }

  if (authState === "SUSPENDED") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-900/60 dark:bg-slate-900">
        <Ban className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Account Suspended
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Your YUVA BHARATH account is currently suspended. Please contact support for assistance.
        </p>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-700"
        >
          Sign Out
        </button>
      </div>
    );
  }

  if (authState === "REJECTED") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm dark:border-amber-900/60 dark:bg-slate-900">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Verification Not Approved
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Your institutional or official verification request was not approved. Please contact
          support or update your details.
        </p>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white dark:bg-slate-700"
        >
          Sign Out
        </button>
      </div>
    );
  }

  if ((authState === "ROLE_REQUIRED" || authState === "ONBOARDING_INCOMPLETE") && !allowIncompleteOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  if (requiredRole && me?.user.role !== requiredRole) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">Access Denied</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          You do not have permission to access the <span className="font-semibold">{requiredRole}</span>{" "}
          portal.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          {me?.user.role && (
            <button
              type="button"
              onClick={() => navigate(`/portal/${me.user.role}`, { replace: true })}
              className="rounded-xl bg-[#1E40AF] px-4 py-2 text-sm font-semibold text-white"
            >
              Go to My Portal
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
