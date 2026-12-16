import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { PORTAL_DEFINITIONS, ROLE_PERMISSION_MATRIX } from "@yuva-bharath/shared";
import { Badge, Button, Card, StateNotice } from "../components/ui/Primitives";

export function PortalShellPage() {
  const { role } = useParams<{ role: string }>();
  const portal = PORTAL_DEFINITIONS.find((item) => item.role === role);

  if (!portal) {
    return (
      <StateNotice
        variant="error"
        title="Unknown Portal Route"
        message={`No portal definition exists for role '${role ?? "unknown"}'.`}
        action={
          <Link to="/">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Return to Foundation Overview
            </Button>
          </Link>
        }
      />
    );
  }

  const permissions = ROLE_PERMISSION_MATRIX[portal.role];

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge tone="navy">{portal.targetPhase}</Badge>
              <Badge tone="amber">
                <Lock className="h-3 w-3" />
                Protected Route Shell
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{portal.name}</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">{portal.summary}</p>
          </div>

          <Link to="/">
            <Button variant="secondary">
              <ArrowLeft className="h-4 w-4" />
              Overview
            </Button>
          </Link>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-blue-700 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Access & Verification Gate
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <strong>Required Gate:</strong> {portal.verificationGate}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This route is structurally isolated for <code className="font-mono text-xs">{portal.role}</code>{" "}
            sessions. Full portal workflows are intentionally deferred beyond Phase 1 so that
            authentication, RLS policies, and verified entity checks are enforced before business
            logic is exposed.
          </p>
          <div className="pt-2">
            <Link to="/auth">
              <Button>Configure Auth in Phase 2</Button>
            </Link>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Scheduled Capabilities & Permissions
          </h2>
          <ul className="space-y-1.5">
            {portal.coreCapabilities.map((cap) => (
              <li
                key={cap}
                className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400" />
                {cap}
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              RBAC Permission Keys
            </p>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((perm) => (
                <Badge key={perm} tone="teal">
                  <span className="font-mono text-[11px]">{perm}</span>
                </Badge>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
