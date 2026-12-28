import { Split } from "lucide-react";
import type { Contradiction } from "../types/audit";

export function ContradictionsPanel({ contradictions }: { contradictions: Contradiction[] }) {
  if (!contradictions.length) return null;
  return (
    <section aria-labelledby="contradictions-heading" className="rounded-lg border border-amber-300 bg-amber-50 p-4">
      <h3 id="contradictions-heading" className="flex items-center gap-2 font-serif text-lg font-medium text-amber-900">
        <Split className="size-4" aria-hidden="true" />
        {contradictions.length} {contradictions.length === 1 ? "contradiction" : "contradictions"} in the brief
      </h3>
      <ul className="mt-3 flex flex-col gap-3">
        {contradictions.map((c, i) => (
          <li key={i} className="rounded-md border border-amber-200 bg-sheet p-3">
            <p className="font-mono text-[11px] uppercase tracking-wider text-amber-800">{c.fields.join(" × ")}</p>
            <p className="mt-1 leading-relaxed text-zinc-900">{c.summary}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {c.quotes.map((q) => (
                <li key={q} className="font-mono text-sm leading-relaxed text-zinc-600">{`“${q}”`}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
