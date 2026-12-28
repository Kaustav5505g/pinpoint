import { AlertOctagon, RotateCcw, X } from "lucide-react";
import { FIELD_NAMES } from "../lib/fallback-analyzer";

export function EmptyState() {
  return (
    <div className="flex flex-col gap-6 py-4">
      <div className="max-w-md">
        <p className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">No audit yet</p>
        <h3 className="mt-2 font-serif text-3xl font-medium leading-tight text-balance">
          Every claim in a brief should point back to a sentence.
        </h3>
        <p className="mt-3 leading-relaxed text-zinc-600">
          Paste a brief or pick a preset, then run the audit. Pinpoint fills these eight fields only with
          quotes it can find verbatim — and turns the gaps into questions for your client.
        </p>
      </div>
      <ul className="flex flex-col gap-2" aria-label="Fields that will be audited">
        {FIELD_NAMES.map((name) => (
          <li
            key={name}
            className="flex items-center justify-between rounded-md border border-dashed border-zinc-300 px-4 py-3"
          >
            <span className="font-serif text-base text-zinc-700">{name}</span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">Awaiting evidence</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AuditSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Running audit">
      <div className="h-36 animate-pulse rounded-lg border border-zinc-200 bg-zinc-200/50" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-lg border border-zinc-200 bg-sheet p-4">
          <div className="flex justify-between">
            <div className="h-5 w-32 animate-pulse rounded bg-zinc-200" />
            <div className="h-5 w-20 animate-pulse rounded-full bg-zinc-200" />
          </div>
          <div className="h-4 w-3/4 animate-pulse rounded bg-zinc-200" />
          <div className="h-10 w-full animate-pulse rounded bg-zinc-100" />
        </div>
      ))}
    </div>
  );
}

export function ErrorBanner({ message, onRetry, onDismiss }: { message: string; onRetry: () => void; onDismiss: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4">
      <AlertOctagon className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-serif text-base font-medium text-rose-900">The audit could not be completed</p>
        <p className="mt-1 font-mono text-sm leading-relaxed break-words text-rose-800">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-rose-700 px-3 py-1.5 font-mono text-xs text-rose-50 hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-900 focus-visible:ring-offset-2"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Retry audit
        </button>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss error"
        className="rounded p-1 text-rose-700 hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-900"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
