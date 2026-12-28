import type { AnalyzeResponse } from "../types/audit";
import { STATE_STYLES } from "../lib/state-styles";
import { cn } from "../lib/utils";

export function computeReadiness(result: AnalyzeResponse) {
  const total = result.fields.length || 1;
  const confirmed = result.fields.filter((f) => f.state === "confirmed").length;
  const unclear = result.fields.filter((f) => f.state === "unclear").length;
  const missing = result.fields.filter((f) => f.state === "missing").length;
  const quoted = result.fields.filter((f) => f.quote).length;
  const verified = result.fields.filter((f) => f.quote && f.verified).length;
  const raw = ((confirmed + unclear * 0.5) / total) * 100 - result.contradictions.length * 10;
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const label = score >= 80 ? "Ready to scope" : score >= 50 ? "Needs clarification" : "Not ready to scope";
  return { total, confirmed, unclear, missing, quoted, verified, score, label };
}

export function SummaryMetrics({ result }: { result: AnalyzeResponse }) {
  const r = computeReadiness(result);
  const stats = [
    { label: "Confirmed", value: r.confirmed, tone: STATE_STYLES.confirmed.text },
    { label: "Unclear", value: r.unclear, tone: STATE_STYLES.unclear.text },
    { label: "Missing", value: r.missing, tone: STATE_STYLES.missing.text },
    { label: "Quotes verified", value: `${r.verified}/${r.quoted}`, tone: "text-zinc-900" },
  ];

  return (
    <section aria-label="Audit summary" className="rounded-lg border border-zinc-200 bg-sheet p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">Scope readiness</p>
          <p className="mt-1 font-serif text-2xl font-medium leading-tight">{r.label}</p>
        </div>
        <p className="font-mono text-3xl font-medium tabular-nums">
          {r.score}
          <span className="text-base text-zinc-400">/100</span>
        </p>
      </div>

      <div
        className="mt-3 flex h-2 overflow-hidden rounded-full bg-zinc-200"
        role="img"
        aria-label={`${r.confirmed} confirmed, ${r.unclear} unclear, ${r.missing} missing of ${r.total} fields`}
      >
        {(["confirmed", "unclear", "missing"] as const).map((state) => {
          const count = state === "confirmed" ? r.confirmed : state === "unclear" ? r.unclear : r.missing;
          return count ? (
            <span key={state} className={cn("h-full", STATE_STYLES[state].bar)} style={{ width: `${(count / r.total) * 100}%` }} />
          ) : null;
        })}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-0.5">
            <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">{s.label}</dt>
            <dd className={cn("font-mono text-xl font-medium tabular-nums", s.tone)}>{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
