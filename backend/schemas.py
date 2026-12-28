from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field

FieldState = Literal["confirmed", "unclear", "missing"]
AnalysisSource = Literal["llm", "fallback"]

FIELD_NAMES: list[str] = [
    "Goal",
    "Deliverables",
    "Audience",
    "Deadline",
    "Budget",
    "Content & Assets",
    "Platform & Constraints",
    "Approval Criteria",
]


class Span(BaseModel):
    start: int = Field(..., ge=0)
    end: int = Field(..., ge=0)


class AuditField(BaseModel):
    name: str
    state: FieldState
    value: str = "To be confirmed"
    quote: str | None = None
    span: Span | None = None
    verified: bool = False
    vague_flags: list[str] = Field(default_factory=list)
    question: str | None = None


class DeliverableItem(BaseModel):
    id: str
    title: str
    state: FieldState = "unclear"
    quote: str | None = None
    span: Span | None = None
    checked: bool = False


class ClientQuestion(BaseModel):
    id: str
    field_name: str
    priority: Literal["high", "medium", "low"] = "medium"
    question: str


class Contradiction(BaseModel):
    fields: list[str]
    summary: str
    quotes: list[str] = Field(default_factory=list)


class AnalyzeRequest(BaseModel):
    brief: str = Field(..., min_length=1, max_length=25_000)


class AnalyzeResponse(BaseModel):
    source: AnalysisSource
    model_used: str | None = None
    fallback_reason: str | None = None
    fields: list[AuditField]
    deliverables: list[DeliverableItem] = Field(default_factory=list)
    questions: list[ClientQuestion] = Field(default_factory=list)
    contradictions: list[Contradiction] = Field(default_factory=list)