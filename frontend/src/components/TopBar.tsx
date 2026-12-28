import { Check, Copy, Download, Loader2, Play } from "lucide-react";
import type { AnalyzeResponse } from "../types/audit";
import { PRESET_BRIEFS } from "../lib/presets";
import { cn } from "../lib/utils";

export type AuditStatus = "idle" | "loading" | "success" | "error";

interface TopBarProps {
  activePreset: string | null;
  onPreset: (id: string) => void;
  status: AuditStatus;
  result: AnalyzeResponse | null;
  canAudit: boolean;
  onAudit: () => void;
  onCopyRaw: () => void;
  copiedRaw: boolean;
  onExport: () => void;
}

function PinpointLogo() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5 shrink-0 text-zinc-900"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
    </svg>
  );
}

function SourceStatus({ status, result }: { status: AuditStatus; result: AnalyzeResponse | null }) {
  if (status === "loading") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-sheet px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-600">
        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
        Auditing
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-rose-700">
        <span className="size-1.5 rounded-full bg-rose-500" aria-hidden="true" />
        Audit failed
      </span>
    );
  }
  if (!result) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-sheet px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
        <span className="size-1.5 rounded-full bg-zinc-400" aria-hidden="true" />
        Idle
      </span>
    );
  }
  if (result.source === "llm") {
    return (
      <span
        title={result.model_used ?? "unknown model"}
        className="inline-flex max-w-72 shrink-0 items-center gap-1.5 truncate rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-emerald-700"
      >
        <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
        <span className="truncate">LLM · {result.model_used ?? "unknown model"}</span>
      </span>
    );
  }
  const reason = result.fallback_reason ?? "NIM unavailable; deterministic rules used";
  return (
    <span
      title={`Fallback reason: ${reason}`}
      aria-label={`Fallback reason: ${reason}`}
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-amber-800"
    >
      <span className="size-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      Fallback · rule-based
    </span>
  );
}

export function TopBar(props: TopBarProps) {
  const { activePreset, onPreset, status, result, canAudit, onAudit, onCopyRaw, copiedRaw, onExport } = props;
  const loading = status === "loading";

  return (
    <header className="flex min-w-0 flex-col gap-3 border-b border-zinc-300 bg-sheet px-4 py-3 xl:h-16 xl:flex-row xl:items-center xl:gap-6 xl:py-0">
      <div className="flex shrink-0 items-center gap-2.5">
        <PinpointLogo />
        <div className="flex items-baseline gap-2">
          <h1 className="font-serif text-xl font-semibold tracking-tight">Pinpoint</h1>
          <span className="hidden font-mono text-[11px] uppercase tracking-widest text-zinc-500 sm:inline">
            Brief audit workbench
          </span>
        </div>
      </div>

      <nav aria-label="Preset briefs" className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
        <span className="shrink-0 font-mono text-[11px] uppercase tracking-widest text-zinc-500">Presets</span>
        {PRESET_BRIEFS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPreset(p.id)}
            disabled={loading}
            aria-pressed={activePreset === p.id}
            className={cn(
              "shrink-0 rounded-md border px-2.5 py-1 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-1 disabled:opacity-50 active:scale-[0.98]",
              activePreset === p.id
                ? "border-zinc-900 bg-zinc-900 text-zinc-50"
                : "border-zinc-300 bg-sheet text-zinc-700 hover:border-zinc-500 hover:text-zinc-900",
            )}
          >
            {p.label}
          </button>
        ))}
      </nav>

      <div className="flex w-full min-w-0 shrink-0 flex-nowrap items-center gap-2 overflow-x-auto xl:w-auto">
        <SourceStatus status={status} result={result} />
        <button
          type="button"
          onClick={onCopyRaw}
          disabled={!canAudit}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-300 bg-sheet px-2.5 py-1.5 font-mono text-xs text-zinc-700 hover:border-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:opacity-40"
        >
          {copiedRaw ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copiedRaw ? "Copied" : "Copy raw"}
        </button>
        <button
          type="button"
          onClick={onExport}
          disabled={!result}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-300 bg-sheet px-2.5 py-1.5 font-mono text-xs text-zinc-700 hover:border-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:opacity-40"
        >
          <Download className="size-3.5" aria-hidden="true" />
          Export JSON
        </button>
        <button
          type="button"
          onClick={onAudit}
          disabled={!canAudit || loading}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-zinc-900 px-3 py-1.5 font-mono text-xs font-medium text-zinc-50 hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 disabled:opacity-40"
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Play className="size-3.5" aria-hidden="true" />}
          {loading ? "Auditing…" : "Run audit"}
        </button>
      </div>
    </header>
  );
}