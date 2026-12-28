import { useMemo, type KeyboardEvent, type Ref } from "react";
import { buildSegments, type HighlightRange } from "../lib/segments";
import { STATE_STYLES } from "../lib/state-styles";
import { cn } from "../lib/utils";

interface HighlightedBriefProps {
  text: string;
  ranges: HighlightRange[];
  activeKey: string | null;
  flashNonce: number;
  onSelect: (key: string, segmentStart?: number) => void;
  containerRef: Ref<HTMLDivElement>;
}

export function HighlightedBrief({ text, ranges, activeKey, flashNonce, onSelect, containerRef }: HighlightedBriefProps) {
  const segments = useMemo(() => buildSegments(text.length, ranges), [text, ranges]);
  const tabbable = new Set<string>();

  return (
    <div
      ref={containerRef}
      className="min-w-0 whitespace-pre-wrap break-words font-mono text-sm leading-8 text-zinc-800"
      aria-label="Brief with evidence highlights"
    >
      {segments.map((seg) => {
        const slice = text.slice(seg.start, seg.end);
        if (!seg.ranges.length) return <span key={seg.start}>{slice}</span>;

        const primary = seg.ranges[0];
        const isActive = seg.ranges.some((r) => r.key === activeKey);
        const firstForKey = !tabbable.has(primary.key);
        tabbable.add(primary.key);
        const handleKey = (e: KeyboardEvent<HTMLSpanElement>) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onSelect(primary.key, seg.start);
          }
        };

        return (
          <span
            key={`${seg.start}-${isActive ? flashNonce : 0}`}
            data-keys={seg.ranges.map((r) => r.key).join(" ")}
            data-start={seg.start}
            role="button"
            tabIndex={firstForKey ? 0 : -1}
            aria-label={`${primary.label} — ${STATE_STYLES[primary.state].label}. Show in audit.`}
            title={seg.ranges.map((r) => r.label).join(" · ")}
            onClick={() => onSelect(primary.key, seg.start)}
            onKeyDown={handleKey}
            className={cn(
              "cursor-pointer rounded-[3px] px-px underline decoration-2 underline-offset-[5px] transition-colors focus-visible:outline-2 focus-visible:outline-zinc-900",
              STATE_STYLES[primary.state].mark,
              seg.ranges.length > 1 && "decoration-[3px]",
              isActive && "pp-mark-flash bg-zinc-900/10 decoration-zinc-900",
            )}
          >
            {slice}
          </span>
        );
      })}
    </div>
  );
}
