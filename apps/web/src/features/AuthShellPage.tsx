import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { Badge, Button, Card } from "../components/ui/Primitives";

export function AuthShellPage() {
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <Badge tone="royal">Phase 2 Authentication Target</Badge>
          <Link to="/">
            <Button variant="ghost">
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          </Link>
        </div>

        <div className="flex items-start gap-3">
          <KeyRound className="mt-1 h-6 w-6 text-blue-700 dark:text-blue-400" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              YUVA BHARATH Authentication & Role Onboarding
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Email/password and Google OAuth powered by Supabase Auth will be wired in Phase 2,
              enforcing server-side role provisioning and Admin verification gates for institutional
              and government accounts.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
          <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
            Security Design Notice
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>Self-registration is never permitted for the Admin role.</li>
            <li>Government official accounts require explicit Admin jurisdiction authorization.</li>
            <li>All sessions verify JWT tokens server-side against PostgreSQL role records.</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
