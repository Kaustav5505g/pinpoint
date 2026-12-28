import type { KeyboardEvent, Ref } from "react";
import { AlertTriangle, Eraser } from "lucide-react";
import type { HighlightRange } from "../lib/segments";
import { cn } from "../lib/utils";
import { HighlightedBrief } from "./HighlightedBrief";

interface BriefPaneProps {
  brief: string;
  onChange: (value: string) => void;
  onAudit: () => void;
  onClear: () => void;
  highlightOn: boolean;
  onToggleHighlight: () => void;
  canHighlight: boolean;
  isStale: boolean;
  ranges: HighlightRange[];
  activeKey: string | null;
  flashNonce: number;
  onSelect: (key: string, segmentStart?: number) => void;
  previewRef: Ref<HTMLDivElement>;
}

export function BriefPane(props: BriefPaneProps) {
  const {
    brief,
    onChange,
    onAudit,
    onClear,
    highlightOn,
    onToggleHighlight,
    canHighlight,
    isStale,
    ranges,
    activeKey,
    flashNonce,
    onSelect,
    previewRef,
  } = props;
  const showPreview = highlightOn && canHighlight;

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onAudit();
    }
  };

  return (
    <section
      aria-labelledby="brief-heading"
      className="flex min-w-0 min-h-[60vh] flex-col border-zinc-300 lg:min-h-0 lg:w-[45%] lg:border-r"
    >
      <div className="flex items-center justify-between gap-3 border-b border-zinc-300 px-5 py-3">
        <div className="flex items-baseline gap-3">
          <h2 id="brief-heading" className="font-serif text-lg font-medium">
            Client project brief
          </h2>
          <span className="font-mono text-[11px] tabular-nums text-zinc-500">{brief.length} chars</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span id="highlight-label" className="font-mono text-[11px] uppercase tracking-wider text-zinc-600">
            Highlight spans
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={showPreview}
            aria-labelledby="highlight-label"
            disabled={!canHighlight}
            onClick={onToggleHighlight}
            className={cn(
              "relative h-5 w-9 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40",
              showPreview ? "border-zinc-900 bg-zinc-900" : "border-zinc-300 bg-zinc-200",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-0.5 left-0.5 size-3.5 rounded-full bg-sheet shadow-sm transition-transform",
                showPreview && "translate-x-4",
              )}
            />
          </button>
        </div>
      </div>

      {isStale && (
        <p className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2 font-mono text-xs text-amber-800">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          Brief edited since the last audit — re-run to refresh spans.
        </p>
      )}

      <div className="relative min-h-0 flex-1 overflow-y-auto bg-sheet">
        {showPreview ? (
          <div className="min-w-0 px-6 py-5">
            <HighlightedBrief
              text={brief}
              ranges={ranges}
              activeKey={activeKey}
              flashNonce={flashNonce}
              onSelect={onSelect}
              containerRef={previewRef}
            />
          </div>
        ) : (
          <>
            <label htmlFor="brief-input" className="sr-only">
              Client project brief
            </label>
            <textarea
              id="brief-input"
              value={brief}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              placeholder="Paste a client brief here, or pick a preset above. Pinpoint will quote the exact evidence for each field and list what to ask next."
              className="block h-full min-h-[50vh] w-full resize-none bg-transparent px-6 py-5 font-mono text-sm leading-8 text-zinc-800 placeholder:text-zinc-400 focus:outline-none lg:min-h-0"
            />
          </>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-300 px-5 py-2.5">
        <div className="flex items-center gap-4 font-mono text-[11px] text-zinc-600">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm border-b-2 border-emerald-600/70 bg-emerald-100" aria-hidden="true" />
            Confirmed
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-4 rounded-sm border-b-2 border-amber-500/80 bg-amber-100" aria-hidden="true" />
            Unclear
          </span>
          <span className="hidden text-zinc-500 sm:inline">
            {showPreview ? "Toggle off to edit" : "⌘/Ctrl + Enter to audit"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClear}
          disabled={!brief}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-xs text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:opacity-40"
        >
          <Eraser className="size-3.5" aria-hidden="true" />
          Clear
        </button>
      </div>
    </section>
  );
}
