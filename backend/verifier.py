from __future__ import annotations

import re
from .schemas import AnalyzeResponse, AuditField, FIELD_NAMES

VAGUE_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("asap", re.compile(r"\b(asap|urgent|urgently|whenever|soon)\b", re.I)),
    ("modern/clean", re.compile(r"\b(modern|sleek|clean|nice|good|awesome|cool)\b", re.I)),
    ("flexible budget", re.compile(r"\b(flexible|tbd|open budget|whatever works|reasonable)\b", re.I)),
    ("standard/usual", re.compile(r"\b(standard|usual|typical|normal|etc\.?)\b", re.I)),
]


def find_exact_span(source_text: str, quote: str | None) -> tuple[str | None, int | None, int | None]:
    if not quote:
        return None, None, None

    cleaned = quote.strip()
    if not cleaned:
        return None, None, None

    idx = source_text.find(cleaned)
    if idx != -1:
        return cleaned, idx, idx + len(cleaned)

    # Secondary check: collapse internal whitespace only if exact match fails,
    # still returning a real substring from source_text when possible.
    collapsed = re.sub(r"\s+", " ", cleaned)
    if collapsed != cleaned:
        idx = source_text.find(collapsed)
        if idx != -1:
            return collapsed, idx, idx + len(collapsed)

    return None, None, None


def detect_vague_flags(text: str) -> list[str]:
    flags: list[str] = []
    for label, pattern in VAGUE_PATTERNS:
        if pattern.search(text):
            flags.append(label)
    return flags


def verify_field(source_text: str, field: AuditField) -> AuditField:
    quote, start, end = find_exact_span(source_text, field.quote)
    flags = detect_vague_flags(f"{field.value} {quote or ''}")

    if quote is not None and start is not None and end is not None:
        field.quote = quote
        field.span = {"start": start, "end": end}  # type: ignore[arg-type]
        field.verified = True
        if field.state == "missing":
            field.state = "unclear"
    else:
        field.quote = None
        field.span = None
        field.verified = False
        if field.state == "confirmed":
            # Never allow an ungrounded "confirmed" claim past verification.
            field.state = "unclear"
        if not field.value or field.value.strip() == "":
            field.value = "To be confirmed"

    if flags and field.state == "confirmed":
        field.state = "unclear"

    field.vague_flags = flags
    return field


def verify_response(source_text: str, response: AnalyzeResponse) -> AnalyzeResponse:
    by_name = {f.name: f for f in response.fields}
    normalized_fields: list[AuditField] = []

    for name in FIELD_NAMES:
        existing = by_name.get(name) or AuditField(name=name, state="missing", value="To be confirmed")
        existing.name = name
        normalized_fields.append(verify_field(source_text, existing))

    response.fields = normalized_fields

    for item in response.deliverables:
        quote, start, end = find_exact_span(source_text, item.quote)
        if quote is not None and start is not None and end is not None:
            item.quote = quote
            item.span = {"start": start, "end": end}  # type: ignore[arg-type]
        else:
            item.quote = None
            item.span = None
            if item.state == "confirmed":
                item.state = "unclear"

    return response