import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Badge, Button, Card, StateNotice } from "../components/ui/Primitives";
import { apiClient, type RoleMetaItem } from "../lib/api";

export function RolesPage() {
  const [roles, setRoles] = useState<RoleMetaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRoles = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getRolesMeta();
      setRoles(res.roles);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load RBAC matrix.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRoles();
  }, []);

  if (loading) {
    return (
      <StateNotice
        variant="loading"
        title="Loading RBAC Matrix"
        message="Retrieving canonical role permissions from /api/v1/meta/roles..."
      />
    );
  }

  if (error) {
    return (
      <StateNotice
        variant="error"
        title="Unable to Load Roles Matrix"
        message={error}
        action={<Button onClick={() => void loadRoles()}>Retry</Button>}
      />
    );
  }

  if (roles.length === 0) {
    return (
      <StateNotice
        variant="empty"
        title="No Roles Defined"
        message="The RBAC registry returned an empty role list."
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-6 w-6 text-blue-700 dark:text-blue-400" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              Seven-Role RBAC & Verification Matrix
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Live permissions served from <code className="font-mono text-xs">@yuva-bharath/shared</code>{" "}
              via the Express gateway. Server middleware and PostgreSQL RLS enforce these rules on
              every request.
            </p>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60">
                <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Role</th>
                <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">Route</th>
                <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">
                  Verification Gate
                </th>
                <th className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-300">
                  Authorized Capabilities
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {roles.map((item) => (
                <tr key={item.role} className="align-top">
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-900 dark:text-white">{item.name}</p>
                    <span className="font-mono text-xs text-slate-500">{item.role}</span>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-blue-700 dark:text-blue-400">
                    {item.route}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-700 dark:text-slate-300">
                    {item.verificationGate}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {item.permissions.map((perm) => (
                        <Badge key={perm} tone="teal">
                          <span className="font-mono text-[11px]">{perm}</span>
                        </Badge>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
