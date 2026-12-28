import type { Ref } from "react";
import type { AnalyzeResponse } from "../types/audit";
import type { AuditStatus } from "./TopBar";
import { fieldKey } from "../lib/utils";
import { AuditSkeleton, EmptyState, ErrorBanner } from "./AuditStates";
import { ContradictionsPanel } from "./ContradictionsPanel";
import { DeliverablesChecklist } from "./DeliverablesChecklist";
import { FieldCard } from "./FieldCard";
import { QuestionsPanel } from "./QuestionsPanel";
import { SummaryMetrics } from "./SummaryMetrics";

interface AuditPaneProps {
  status: AuditStatus;
  result: AnalyzeResponse | null;
  sourceBrief: string;
  error: string | null;
  activeKey: string | null;
  flashNonce: number;
  onRetry: () => void;
  onDismissError: () => void;
  onSelectField: (key: string) => void;
  onLocateDeliverable: (key: string) => void;
  onToggleDeliverable: (id: string) => void;
  registerCard: (key: string, el: HTMLElement | null) => void;
  scrollRef: Ref<HTMLElement>;
}

export function AuditPane(props: AuditPaneProps) {
  const { status, result, error, activeKey, flashNonce, onRetry, onDismissError } = props;

  return (
    <section
      ref={props.scrollRef}
      aria-labelledby="audit-heading"
      aria-busy={status === "loading"}
      className="min-w-0 flex-1 overflow-x-hidden bg-paper lg:min-h-0 lg:w-[55%] lg:overflow-y-auto"
    >
      <div className="mx-auto flex min-w-0 max-w-3xl flex-col gap-4 px-5 py-5">
        <div className="flex items-baseline justify-between">
          <h2 id="audit-heading" className="font-serif text-lg font-medium">
            Audit
          </h2>
          {result && status !== "loading" && (
            <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
              {result.fields.length} fields · {result.deliverables.length} deliverables
            </span>
          )}
        </div>

        {status === "error" && error && <ErrorBanner message={error} onRetry={onRetry} onDismiss={onDismissError} />}

        {status === "loading" ? (
          <AuditSkeleton />
        ) : result ? (
          <>
            <SummaryMetrics result={result} />
            <ContradictionsPanel contradictions={result.contradictions} />
            <div className="flex min-w-0 flex-col gap-3">
              <h3 className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">Field evidence</h3>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 2xl:grid-cols-[repeat(2,minmax(0,1fr))]">
                {result.fields.map((field) => {
                  const key = fieldKey(field.name);
                  return (
                    <FieldCard
                      key={field.name}
                      field={field}
                      sourceBrief={props.sourceBrief}
                      active={activeKey === key}
                      flashNonce={flashNonce}
                      onSelect={() => props.onSelectField(key)}
                      registerRef={(el) => props.registerCard(key, el)}
                    />
                  );
                })}
              </div>
            </div>
            <DeliverablesChecklist
              items={result.deliverables}
              activeKey={activeKey}
              onToggle={props.onToggleDeliverable}
              onLocate={props.onLocateDeliverable}
            />
            <QuestionsPanel questions={result.questions} />
          </>
        ) : status !== "error" ? (
          <EmptyState />
        ) : null}
      </div>
    </section>
  );
}
