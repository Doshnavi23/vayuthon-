import { useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

interface FraudResult {
  riskScore: number;
  band: string;
  indicators: Array<{ rule: string; weight: number; matchedText: string }>;
  recommendation: string;
}

export function JobSafetyCenter() {
  const { apiFetch } = useAuth();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<FraudResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCheck(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length < 10) {
      setError("Please paste at least 10 characters of a job description or message.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch<FraudResult>("/workflows/fraud/check", {
        method: "POST",
        body: JSON.stringify({ text: text.trim() })
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to run safety check.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <ShieldCheck className="h-5 w-5 text-[#0D9488]" />
          AI Job Safety Center &amp; Scam Checker
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Paste a job description, internship offer, or recruitment email to check for deterministic fraud indicators.
        </p>
      </div>

      <form onSubmit={handleCheck} className="space-y-3">
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste job description, offer message, or payment request..."
          className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
        />
        {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#1E40AF] px-5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
        >
          {loading ? "Analyzing..." : "Check Safety"}
        </button>
      </form>

      {result && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-bold">
              {result.riskScore >= 50 ? (
                <ShieldAlert className="h-5 w-5 text-rose-600" />
              ) : result.riskScore >= 25 ? (
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              )}
              {result.band}
            </span>
            <span className="text-lg font-bold text-[#1E40AF]">{result.riskScore} / 100</span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">{result.recommendation}</p>
          {result.indicators.length > 0 && (
            <ul className="space-y-1 text-xs text-rose-600">
              {result.indicators.map((ind, idx) => (
                <li key={idx}>
                  • <strong>{ind.rule}</strong> (+{ind.weight}): &ldquo;{ind.matchedText}&rdquo;
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
