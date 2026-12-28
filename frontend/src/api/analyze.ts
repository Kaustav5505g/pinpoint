import type { AnalyzeResponse } from "../types/audit";

const API_BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/$/, "");

export class AnalyzeError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "AnalyzeError";
    this.status = status;
  }
}

function isAnalyzeResponse(value: unknown): value is AnalyzeResponse {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    (v.source === "llm" || v.source === "fallback") &&
    Array.isArray(v.fields) &&
    Array.isArray(v.deliverables) &&
    Array.isArray(v.questions) &&
    Array.isArray(v.contradictions)
  );
}

async function readErrorDetail(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.detail === "string") return body.detail;
    if (typeof body?.error === "string") return body.error;
  } catch {
    // Non-JSON error bodies fall through to the status text.
  }
  return res.statusText || "Request failed";
}

export async function analyzeBrief(brief: string, signal?: AbortSignal): Promise<AnalyzeResponse> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ brief }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new AnalyzeError("Could not reach the audit service. Check that the backend is running.");
  }

  if (!res.ok) {
    throw new AnalyzeError(`Audit failed (${res.status}): ${await readErrorDetail(res)}`, res.status);
  }

  const data: unknown = await res.json().catch(() => null);
  if (!isAnalyzeResponse(data)) {
    throw new AnalyzeError("The audit service returned an unexpected response shape.", res.status);
  }
  return data;
}
