import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Database,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck
} from "lucide-react";
import type { HealthPayload, InnovationStage } from "@yuva-bharath/shared";
import { Badge, Button, Card, StateNotice } from "../components/ui/Primitives";
import { apiClient, type ArchitectureMeta } from "../lib/api";
import { isSupabaseBrowserConfigured } from "../lib/supabase";

export function OverviewPage() {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [meta, setMeta] = useState<ArchitectureMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<InnovationStage | null>(null);

  const loadFoundationState = async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthData, archData] = await Promise.all([
        apiClient.getHealth(),
        apiClient.getArchitectureMeta()
      ]);
      setHealth(healthData);
      setMeta(archData);
      if (archData.innovationLoop.length > 0) {
        setSelectedStage((prev) => prev ?? archData.innovationLoop[0]);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the YUVA BHARATH API server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFoundationState();
  }, []);

  if (loading) {
    return (
      <StateNotice
        variant="loading"
        title="Connecting to YUVA BHARATH API Gateway"
        message="Fetching verified architecture metadata and service health from /api/v1..."
      />
    );
  }

  if (error || !meta || !health) {
    return (
      <StateNotice
        variant="error"
        title="Backend API Connection Failed"
        message={
          error ??
          "Ensure the Express API server is running on port 4000 (npm.cmd run dev)."
        }
        action={
          <Button onClick={() => void loadFoundationState()}>
            <RefreshCw className="h-4 w-4" />
            Retry Connection
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">Phase 1 Foundation Shell</Badge>
              <Badge tone="teal">
                <CheckCircle2 className="h-3 w-3" />
                API Connected
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {meta.productName}
            </h1>
            <p className="max-w-3xl text-sm text-slate-600 dark:text-slate-300">
              {meta.tagline} — Scalable monorepo foundation uniting seven role-protected portals,
              consent-first skill verification, Smart Applications, and zero-PII regional skill
              intelligence for India.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/roles">
              <Button variant="secondary">
                <ShieldCheck className="h-4 w-4" />
                Inspect RBAC Matrix
              </Button>
            </Link>
            <Link to="/portal/student">
              <Button>
                Open Student Route
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Live Environment Readiness */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              API Gateway
            </span>
            <Server className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
            {health.service} ({health.status.toUpperCase()})
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
            version={health.version} · uptime={health.uptimeSeconds}s
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Supabase & RLS Plane
            </span>
            <Database className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          </div>
          <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
            {isSupabaseBrowserConfigured() ? "Client Keys Present" : "Awaiting Live Project Keys"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Ordered SQL migrations (0001–0004) & RLS ready in supabase/migrations/
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Privacy Firewall
            </span>
            <Lock className="h-4 w-4 text-[#0F1F4B] dark:text-blue-400" />
          </div>
          <p className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
            Zero-PII Govt Analytics
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            k-anonymity threshold enforced at n &ge; {meta.privacyGuarantees.kAnonymityThreshold}
          </p>
        </Card>
      </div>

      {/* Core Innovation Closed Loop Explorer */}
      <Card className="p-6">
        <div className="flex flex-col gap-1 border-b border-slate-200 pb-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Core Innovation Closed-Loop Architecture (15 Stages)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Select any stage to inspect the architectural actor and responsibility across the
            student-to-government feedback loop.
          </p>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="grid gap-2 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-3">
            {meta.innovationLoop.map((stage) => {
              const isSelected = selectedStage?.stageNumber === stage.stageNumber;
              return (
                <button
                  key={stage.stageNumber}
                  type="button"
                  onClick={() => setSelectedStage(stage)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    isSelected
                      ? "border-blue-600 bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/60"
                      : "border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                      #{String(stage.stageNumber).padStart(2, "0")}
                    </span>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {stage.actor}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {stage.title}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            {selectedStage ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge tone="royal">Stage {selectedStage.stageNumber} of 15</Badge>
                  <Badge tone="teal">{selectedStage.actor}</Badge>
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {selectedStage.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {selectedStage.description}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Select a stage to inspect details.</p>
            )}
          </div>
        </div>
      </Card>

      {/* Seven Interconnected Portals */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Seven Interconnected Portals
          </h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Protected routes scaffolded — modules roll out in Phases 2–7
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {meta.portals.map((portal) => (
            <Card key={portal.role} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {portal.name}
                  </h3>
                  <Badge tone="neutral">{portal.targetPhase}</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {portal.summary}
                </p>
                <ul className="mt-3 space-y-1">
                  {portal.coreCapabilities.map((cap) => (
                    <li
                      key={cap}
                      className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400" />
                      {cap}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {portal.route}
                </span>
                <Link
                  to={portal.route}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Inspect Route
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
