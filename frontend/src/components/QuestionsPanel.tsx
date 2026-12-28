import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { ClientQuestion } from "../types/audit";
import { cn, copyText } from "../lib/utils";

const PRIORITIES: { id: ClientQuestion["priority"]; label: string; tone: string }[] = [
  { id: "high", label: "High priority", tone: "text-rose-700" },
  { id: "medium", label: "Medium priority", tone: "text-amber-800" },
  { id: "low", label: "Low priority", tone: "text-zinc-500" },
];

export function QuestionsPanel({ questions }: { questions: ClientQuestion[] }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = PRIORITIES.flatMap((p) => {
      const group = questions.filter((q) => q.priority === p.id);
      if (!group.length) return [];
      return [`${p.label.toUpperCase()}`, ...group.map((q, i) => `${i + 1}. [${q.field_name}] ${q.question}`), ""];
    })
      .join("\n")
      .trim();
    if (await copyText(text)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <section aria-labelledby="questions-heading" className="rounded-lg border border-zinc-200 bg-sheet">
      <header className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
        <h3 id="questions-heading" className="font-serif text-lg font-medium">
          Questions for the client
        </h3>
        <button
          type="button"
          onClick={handleCopy}
          disabled={!questions.length}
          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-2.5 py-1 font-mono text-xs text-zinc-700 hover:border-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:opacity-40"
        >
          {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copied ? "Copied" : "Copy all"}
        </button>
      </header>
      <span className="sr-only" aria-live="polite">
        {copied ? "Questions copied to clipboard" : ""}
      </span>

      {questions.length === 0 ? (
        <p className="px-4 py-4 text-sm italic text-zinc-500">Nothing to ask — every field is confirmed with evidence.</p>
      ) : (
        <div className="flex flex-col gap-4 px-4 py-4">
          {PRIORITIES.map((p) => {
            const group = questions.filter((q) => q.priority === p.id);
            if (!group.length) return null;
            return (
              <div key={p.id}>
                <h4 className={cn("font-mono text-[11px] uppercase tracking-widest", p.tone)}>
                  {p.label} · {group.length}
                </h4>
                <ol className="mt-2 flex flex-col gap-2.5">
                  {group.map((q) => (
                    <li key={q.id} className="flex flex-col gap-0.5">
                      <span className="font-mono text-[11px] text-zinc-500">{q.field_name}</span>
                      <span className="leading-relaxed text-zinc-900 text-pretty">{q.question}</span>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
