import type { FieldState } from "../types/audit";
import { STATE_STYLES } from "../lib/state-styles";
import { cn } from "../lib/utils";

export function StateBadge({ state, className }: { state: FieldState; className?: string }) {
  const s = STATE_STYLES[state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider",
        s.chip,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  );
}
