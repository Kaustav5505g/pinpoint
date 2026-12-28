import { Check, LocateFixed } from "lucide-react";
import type { DeliverableItem } from "../types/audit";
import { cn, deliverableKey } from "../lib/utils";
import { StateBadge } from "./StateBadge";

interface DeliverablesChecklistProps {
  items: DeliverableItem[];
  activeKey: string | null;
  onToggle: (id: string) => void;
  onLocate: (key: string) => void;
}

export function DeliverablesChecklist({ items, activeKey, onToggle, onLocate }: DeliverablesChecklistProps) {
  const done = items.filter((i) => i.checked).length;
  return (
    <section aria-labelledby="deliverables-heading" className="rounded-lg border border-zinc-200 bg-sheet">
      <header className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <h3 id="deliverables-heading" className="font-serif text-lg font-medium">
          Deliverables checklist
        </h3>
        <span className="font-mono text-[11px] tabular-nums text-zinc-500">
          {done}/{items.length} scoped
        </span>
      </header>
      {items.length === 0 ? (
        <p className="px-4 py-4 text-sm italic text-zinc-500">No deliverables could be extracted from this brief.</p>
      ) : (
        <ul className="divide-y divide-zinc-200">
          {items.map((item) => {
            const key = deliverableKey(item.id);
            const inputId = `deliv-${item.id}`;
            return (
              <li key={item.id} className={cn("flex items-center gap-3 px-4 py-2.5", activeKey === key && "bg-zinc-100")}>
                <input
                  id={inputId}
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => onToggle(item.id)}
                  className="peer sr-only"
                />
                <label
                  htmlFor={inputId}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 peer-focus-visible:[&>span:first-child]:ring-2 peer-focus-visible:[&>span:first-child]:ring-zinc-900"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded border transition-colors",
                      item.checked ? "border-zinc-900 bg-zinc-900 text-zinc-50" : "border-zinc-400 bg-sheet",
                    )}
                  >
                    {item.checked && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className={cn("truncate text-base", item.checked && "text-zinc-500 line-through")}>{item.title}</span>
                </label>
                <StateBadge state={item.state} />
                {item.span ? (
                  <button
                    type="button"
                    onClick={() => onLocate(key)}
                    aria-label={`Locate “${item.quote}” in brief`}
                    title={`“${item.quote}”`}
                    className="rounded p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900"
                  >
                    <LocateFixed className="size-4" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="w-6" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
