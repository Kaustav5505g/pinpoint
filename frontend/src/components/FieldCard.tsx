import type { KeyboardEvent } from "react";
import { AlertTriangle, BadgeCheck, MessageCircleQuestion, ShieldAlert } from "lucide-react";
import type { AuditField } from "../types/audit";
import { snapRangeToWordBoundaries } from "../lib/segments";
import { sourceSpanToUtf16 } from "../lib/spans";
import { cn } from "../lib/utils";
import { StateBadge } from "./StateBadge";

interface FieldCardProps {
  field: AuditField;
  sourceBrief: string;
  active: boolean;
  flashNonce: number;
  onSelect: () => void;
  registerRef: (el: HTMLElement | null) => void;
}

export function FieldCard({ field, sourceBrief, active, flashNonce, onSelect, registerRef }: FieldCardProps) {
  const sourceRange = field.span ? sourceSpanToUtf16(sourceBrief, field.span.start, field.span.end) : null;
  const spanMatches = Boolean(
    sourceRange &&
      sourceRange.start < sourceRange.end &&
      field.quote !== null &&
      sourceBrief.slice(sourceRange.start, sourceRange.end) === field.quote,
  );
  const locatable = spanMatches && field.state !== "missing";
  const boundaryAdjusted =
    spanMatches && sourceRange
      ? snapRangeToWordBoundaries(sourceBrief, sourceRange.start, sourceRange.end).adjusted
      : false;
  const quoteVerification = !field.quote
    ? "No quote"
    : !spanMatches
      ? "Span mismatch"
      : field.verified
        ? "Verified match"
        : "Unverified match";
  const quoteIsVerified = quoteVerification === "Verified match";
  const handleKey = (e: KeyboardEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <article
      ref={registerRef}
      role={locatable ? "button" : undefined}
      tabIndex={locatable ? 0 : undefined}
      onClick={locatable ? onSelect : undefined}
      onKeyDown={locatable ? handleKey : undefined}
      aria-label={`${field.name}: ${field.state}. Quote verification: ${quoteVerification}${locatable ? ". Locate quote in brief." : ""}`}
      className={cn(
        "relative min-w-0 scroll-mt-4 rounded-lg border bg-sheet p-4 text-left [overflow-wrap:anywhere] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900",
        locatable ? "cursor-pointer hover:border-zinc-400" : "cursor-default",
        active ? "border-zinc-900" : "border-zinc-200",
      )}
    >
      {active && <span key={flashNonce} aria-hidden="true" className="pp-card-flash pointer-events-none absolute inset-0 rounded-lg" />}

      <header className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <h4 className="min-w-0 font-serif text-lg font-medium leading-tight">{field.name}</h4>
      </header>

      <dl className="mt-3 grid min-w-0 grid-cols-[minmax(6.5rem,auto)_minmax(0,1fr)] items-start gap-x-3 gap-y-2 border-t border-zinc-200 pt-3">
        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Status</dt>
        <dd className="min-w-0">
          <StateBadge state={field.state} />
        </dd>
        <dt className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Quote verification</dt>
        <dd className={cn("flex min-w-0 items-center gap-1 font-mono text-[11px]", quoteIsVerified ? "text-emerald-700" : "text-rose-700")}>
          {quoteIsVerified ? (
            <BadgeCheck className="size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="min-w-0 break-words">{quoteVerification}</span>
        </dd>
      </dl>

      <figure className="mt-3 min-w-0 rounded-md bg-zinc-100/80 px-3 py-2">
        <figcaption className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Exact quote</figcaption>
        {field.quote ? (
          <blockquote className="mt-1 min-w-0 break-words font-mono text-sm leading-relaxed text-zinc-700">{`“${field.quote}”`}</blockquote>
        ) : (
          <p className="mt-1 text-sm italic text-zinc-500">No exact quote available.</p>
        )}
        {field.span && (
          <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-500">
            {`chars ${field.span.start}–${field.span.end} · 0-based code points, end-exclusive`}
          </p>
        )}
        {field.quote && !field.span && <p className="mt-1 font-mono text-[11px] text-rose-700">No character range available.</p>}
        {field.span && field.quote && !spanMatches && (
          <p className="mt-1 font-mono text-[11px] text-rose-700">Reported range does not match the quote.</p>
        )}
        {boundaryAdjusted && (
          <p className="mt-1 font-mono text-[11px] text-zinc-500">Highlight extended to word boundaries.</p>
        )}
      </figure>

      <div className="mt-3 min-w-0">
        <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">Extracted value</p>
        <p className={cn("mt-1 min-w-0 break-words text-base leading-relaxed text-pretty", field.state === "missing" ? "italic text-zinc-500" : "text-zinc-900")}>
          {field.value}
        </p>
      </div>

      {field.vague_flags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Vagueness flags">
          {field.vague_flags.map((flag) => (
            <li
              key={flag}
              className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] text-amber-800"
            >
              <AlertTriangle className="size-3" aria-hidden="true" />
              {flag}
            </li>
          ))}
        </ul>
      )}

      {field.question && (
        <div className="mt-3 flex gap-2 border-t border-dashed border-zinc-300 pt-3">
          <MessageCircleQuestion className="mt-1 size-4 shrink-0 text-zinc-500" aria-hidden="true" />
          <p className="min-w-0 break-words text-sm leading-relaxed text-zinc-700">
            <span className="mr-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">Follow-up</span>
            {field.question}
          </p>
        </div>
      )}
      {!field.question && (
        <p className="mt-3 border-t border-dashed border-zinc-300 pt-3 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
          No follow-up question
        </p>
      )}
    </article>
  );
}
