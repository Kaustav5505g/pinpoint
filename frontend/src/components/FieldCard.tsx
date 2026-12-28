import type { KeyboardEvent } from "react";
import { AlertTriangle, BadgeCheck, MessageCircleQuestion, ShieldAlert } from "lucide-react";
import type { AuditField } from "../types/audit";
import { cn } from "../lib/utils";
import { StateBadge } from "./StateBadge";

interface FieldCardProps {
  field: AuditField;
  active: boolean;
  flashNonce: number;
  onSelect: () => void;
  registerRef: (el: HTMLElement | null) => void;
}

export function FieldCard({ field, active, flashNonce, onSelect, registerRef }: FieldCardProps) {
  const locatable = Boolean(field.span && field.quote);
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
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={handleKey}
      aria-label={`${field.name}: ${field.state}${locatable ? ". Locate quote in brief." : ""}`}
      className={cn(
        "relative scroll-mt-4 rounded-lg border bg-sheet p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900",
        locatable ? "cursor-pointer hover:border-zinc-400" : "cursor-default",
        active ? "border-zinc-900" : "border-zinc-200",
      )}
    >
      {active && <span key={flashNonce} aria-hidden="true" className="pp-card-flash pointer-events-none absolute inset-0 rounded-lg" />}

      <header className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-serif text-lg font-medium leading-tight">{field.name}</h4>
        <div className="flex flex-wrap items-center gap-1.5">
          {field.quote &&
            (field.verified ? (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                Verified match
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-rose-700">
                <ShieldAlert className="size-3.5" aria-hidden="true" />
                Unverified quote
              </span>
            ))}
          <StateBadge state={field.state} />
        </div>
      </header>

      <p className={cn("mt-2 text-base leading-relaxed text-pretty", field.state === "missing" ? "italic text-zinc-500" : "text-zinc-900")}>
        {field.value}
      </p>

      {field.quote && (
        <figure className="mt-3 rounded-md bg-zinc-100/80 px-3 py-2">
          <blockquote className="font-mono text-sm leading-relaxed text-zinc-700">{`“${field.quote}”`}</blockquote>
          {field.span && (
            <figcaption className="mt-1 font-mono text-[11px] tabular-nums text-zinc-500">
              {`chars ${field.span.start}–${field.span.end}`}
            </figcaption>
          )}
        </figure>
      )}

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
          <p className="text-sm leading-relaxed text-zinc-700">
            <span className="mr-1.5 font-mono text-[11px] uppercase tracking-wider text-zinc-500">Ask</span>
            {field.question}
          </p>
        </div>
      )}
    </article>
  );
}
