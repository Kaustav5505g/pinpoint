import { useCallback, useMemo, useRef, useState } from "react";
import type { AnalyzeResponse } from "./types/audit";
import { analyzeBrief, AnalyzeError } from "./api/analyze";
import { PRESET_BRIEFS } from "./lib/presets";
import { snapRangeToWordBoundaries, type HighlightRange } from "./lib/segments";
import { sourceSpanToUtf16 } from "./lib/spans";
import { copyText, deliverableKey, fieldKey, prefersReducedMotion } from "./lib/utils";
import { AuditPane } from "./components/AuditPane";
import { BriefPane } from "./components/BriefPane";
import { TopBar, type AuditStatus } from "./components/TopBar";

export default function App() {
  const [brief, setBrief] = useState("");
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [auditedBrief, setAuditedBrief] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [status, setStatus] = useState<AuditStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [highlightOn, setHighlightOn] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [flashNonce, setFlashNonce] = useState(0);
  const [copiedRaw, setCopiedRaw] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const previewRef = useRef<HTMLDivElement>(null);
  const auditScrollRef = useRef<HTMLElement>(null);

  const spansValid = result !== null && auditedBrief === brief;

  const ranges = useMemo<HighlightRange[]>(() => {
    if (!result || !spansValid) return [];
    const makeRange = (
      key: string,
      label: string,
      state: "confirmed" | "unclear" | "missing",
      start: number,
      end: number,
      quote: string | null,
    ): HighlightRange | null => {
      if (state === "missing" || quote === null) return null;
      const sourceRange = sourceSpanToUtf16(brief, start, end);
      if (!sourceRange || sourceRange.start === sourceRange.end || brief.slice(sourceRange.start, sourceRange.end) !== quote) {
        return null;
      }
      const display = snapRangeToWordBoundaries(brief, sourceRange.start, sourceRange.end);
      return {
        key,
        label,
        state,
        start: sourceRange.start,
        end: sourceRange.end,
        displayStart: display.start,
        displayEnd: display.end,
        boundaryAdjusted: display.adjusted,
      };
    };
    const fieldRanges = result.fields.flatMap((field) => {
      if (!field.span) return [];
      const range = makeRange(
        fieldKey(field.name),
        field.name,
        field.state,
        field.span.start,
        field.span.end,
        field.quote,
      );
      return range ? [range] : [];
    });
    const deliverableRanges = result.deliverables.flatMap((item) => {
      if (!item.span) return [];
      const range = makeRange(
        deliverableKey(item.id),
        `Deliverable · ${item.title}`,
        item.state,
        item.span.start,
        item.span.end,
        item.quote,
      );
      return range ? [range] : [];
    });
    return [...fieldRanges, ...deliverableRanges];
  }, [result, spansValid, brief]);

  const runAudit = useCallback(async (text: string) => {
    if (!text.trim()) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setError(null);
    setActiveKey(null);
    try {
      const data = await analyzeBrief(text, controller.signal);
      if (controller.signal.aborted) return;
      setResult(data);
      setAuditedBrief(text);
      setHighlightOn(true);
      setStatus("success");
      auditScrollRef.current?.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof AnalyzeError ? err.message : "An unexpected error occurred while auditing.");
      setStatus("error");
    }
  }, []);

  const handlePreset = (id: string) => {
    const preset = PRESET_BRIEFS.find((p) => p.id === id);
    if (!preset) return;
    setBrief(preset.text);
    setActivePreset(id);
    void runAudit(preset.text);
  };

  const handleChange = (value: string) => {
    setBrief(value);
    const preset = PRESET_BRIEFS.find((p) => p.id === activePreset);
    if (preset && preset.text !== value) setActivePreset(null);
  };

  const handleClear = () => {
    abortRef.current?.abort();
    setBrief("");
    setActivePreset(null);
    setResult(null);
    setAuditedBrief(null);
    setStatus("idle");
    setError(null);
    setHighlightOn(false);
    setActiveKey(null);
  };

  const behavior = (): ScrollBehavior => (prefersReducedMotion() ? "auto" : "smooth");

  const focusKey = (key: string) => {
    setActiveKey(key);
    setFlashNonce((n) => n + 1);
  };

  const selectFromBrief = (key: string, segmentStart?: number) => {
    focusKey(key);
    const cardKey = key.startsWith("d-") ? fieldKey("Deliverables") : key;
    requestAnimationFrame(() => {
      const segmentSelector =
        segmentStart === undefined
          ? `[data-keys~="${key}"]`
          : `[data-keys~="${key}"][data-start="${segmentStart}"]`;
      previewRef.current?.querySelector<HTMLElement>(segmentSelector)?.focus({ preventScroll: true });
      cardRefs.current.get(cardKey)?.scrollIntoView({ behavior: behavior(), block: "center" });
    });
  };

  const locateInBrief = (key: string) => {
    focusKey(key);
    if (!spansValid) return;
    setHighlightOn(true);
    requestAnimationFrame(() => {
      const el = previewRef.current?.querySelector<HTMLElement>(`[data-keys~="${key}"]`);
      el?.scrollIntoView({ behavior: behavior(), block: "center" });
      el?.focus({ preventScroll: true });
    });
  };

  const toggleDeliverable = (id: string) => {
    setResult((prev) =>
      prev ? { ...prev, deliverables: prev.deliverables.map((d) => (d.id === id ? { ...d, checked: !d.checked } : d)) } : prev,
    );
  };

  const handleCopyRaw = async () => {
    if (await copyText(brief)) {
      setCopiedRaw(true);
      window.setTimeout(() => setCopiedRaw(false), 1600);
    }
  };

  const handleExport = () => {
    if (!result) return;
    const payload = { brief: auditedBrief, exported_at: new Date().toISOString(), ...result };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "pinpoint-audit.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-paper lg:h-dvh lg:overflow-hidden">
      <TopBar
        activePreset={activePreset}
        onPreset={handlePreset}
        status={status}
        result={result}
        canAudit={brief.trim().length > 0}
        onAudit={() => void runAudit(brief)}
        onCopyRaw={handleCopyRaw}
        copiedRaw={copiedRaw}
        onExport={handleExport}
      />
      <main className="flex min-w-0 flex-1 flex-col lg:min-h-0 lg:flex-row">
        <BriefPane
          brief={brief}
          onChange={handleChange}
          onAudit={() => void runAudit(brief)}
          onClear={handleClear}
          highlightOn={highlightOn}
          onToggleHighlight={() => setHighlightOn((v) => !v)}
          canHighlight={spansValid}
          isStale={result !== null && !spansValid && brief.length > 0}
          ranges={ranges}
          activeKey={activeKey}
          flashNonce={flashNonce}
          onSelect={selectFromBrief}
          previewRef={previewRef}
        />
        <AuditPane
          status={status}
          result={brief.length === 0 && status !== "loading" ? null : result}
          sourceBrief={auditedBrief ?? ""}
          error={error}
          activeKey={activeKey}
          flashNonce={flashNonce}
          onRetry={() => void runAudit(brief)}
          onDismissError={() => {
            setError(null);
            setStatus(result ? "success" : "idle");
          }}
          onSelectField={locateInBrief}
          onLocateDeliverable={locateInBrief}
          onToggleDeliverable={toggleDeliverable}
          registerCard={(key, el) => {
            if (el) cardRefs.current.set(key, el);
            else cardRefs.current.delete(key);
          }}
          scrollRef={auditScrollRef}
        />
      </main>
    </div>
  );
}
