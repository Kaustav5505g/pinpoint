export type FieldState = "confirmed" | "unclear" | "missing";
export type AnalysisSource = "llm" | "fallback";

export interface Span {
  start: number;
  end: number;
}

export interface AuditField {
  name: string;
  state: FieldState;
  value: string;
  quote: string | null;
  span: Span | null;
  verified: boolean;
  vague_flags: string[];
  question: string | null;
}

export interface DeliverableItem {
  id: string;
  title: string;
  state: FieldState;
  quote: string | null;
  span: Span | null;
  checked: boolean;
}

export interface ClientQuestion {
  id: string;
  field_name: string;
  priority: "high" | "medium" | "low";
  question: string;
}

export interface Contradiction {
  fields: string[];
  summary: string;
  quotes: string[];
}

export interface AnalyzeResponse {
  source: AnalysisSource;
  model_used: string | null;
  fallback_reason: string | null;
  fields: AuditField[];
  deliverables: DeliverableItem[];
  questions: ClientQuestion[];
  contradictions: Contradiction[];
}
