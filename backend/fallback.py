from __future__ import annotations

import re
from .schemas import AnalyzeResponse, AuditField, ClientQuestion, DeliverableItem, FIELD_NAMES
from .verifier import find_exact_span, verify_response

_PATTERNS: dict[str, list[re.Pattern[str]]] = {
    "Goal": [
        re.compile(
            r"(?:want|need|build|create|redesign|refresh|rebuild|develop|launch)\s+[^\n.!?]{3,90}",
            re.I,
        )
    ],
    "Deliverables": [
        re.compile(
            r"(?:website|site|app|menu|catalog|ordering|order\s+(?:cakes|pastries|online)|checkout|dashboard)[^\n.!?]{0,60}",
            re.I,
        )
    ],
    "Deadline": [re.compile(r"(?:by|before|due|launch(?:ing)?\s+(?:on|by)|deadline)\s+[^\n.!?]{2,40}", re.I)],
    "Budget": [
        re.compile(
            r"(?:[$₹€£]|usd|inr)\s?\d[\d,\.]*\s*(?:k|m|lakhs?|crores?)?|\bbudget[^\n.!?]{0,30}",
            re.I,
        )
    ],
    "Audience": [re.compile(r"(?:for|target(?:ing)?|audience|users|customers)\s+[^\n.!?]{3,60}", re.I)],
    "Content & Assets": [
        re.compile(r"(?:copy|branding|assets|media|brand guidelines)[^\n.!?]{0,60}", re.I)
    ],
    "Platform & Constraints": [
        re.compile(
            r"\b(?:ios|android|mobile\s+and\s+web|web|react|next\.?js|wordpress|shopify|mobile|desktop|accessibility|wcag)\b[^\n.!?]{0,40}",
            re.I,
        )
    ],
    "Approval Criteria": [
        re.compile(r"(?:final\s+)?sign-?off[^\n.!?]{0,60}|approv(?:al|ed)[^\n.!?]{0,60}", re.I)
    ],
}

_DEFAULT_QUESTIONS: dict[str, tuple[str, str]] = {
    "Goal": ("high", "What is the single primary outcome that defines success for this project?"),
    "Deliverables": ("high", "Which exact screens, features, or artifacts must be delivered for v1?"),
    "Audience": ("medium", "Who is the primary user segment, and what job are they trying to finish?"),
    "Deadline": ("high", "Is there a fixed launch date or milestone review we must hit?"),
    "Budget": ("high", "What is the approved budget range or cap for this scope?"),
    "Content & Assets": ("medium", "Will you provide copy, brand guidelines, media, or API credentials before build?"),
    "Platform & Constraints": ("medium", "Are there required platforms, integrations, compliance rules, or hosting limits?"),
    "Approval Criteria": ("medium", "Who signs off on deliverables, and what counts as acceptance?"),
}


def run_fallback(brief: str, reason: str = "deterministic fallback active") -> AnalyzeResponse:
    fields: list[AuditField] = []
    questions: list[ClientQuestion] = []

    for idx, name in enumerate(FIELD_NAMES):
        matched_quote: str | None = None
        for pat in _PATTERNS.get(name, []):
            m = pat.search(brief)
            if m:
                candidate = m.group(0).strip()
                q, _, _ = find_exact_span(brief, candidate)
                if q:
                    matched_quote = q
                    break

        state = "unclear" if matched_quote else "missing"
        value = matched_quote if matched_quote else "To be confirmed"

        fields.append(
            AuditField(
                name=name,
                state=state,
                value=value,
                quote=matched_quote,
                question=_DEFAULT_QUESTIONS[name][1],
            )
        )

        prio, q_text = _DEFAULT_QUESTIONS[name]
        questions.append(
            ClientQuestion(
                id=f"q-{idx + 1}",
                field_name=name,
                priority=prio,  # type: ignore[arg-type]
                question=q_text,
            )
        )

    deliverables: list[DeliverableItem] = []
    for i, line in enumerate(re.split(r"[\n•\-]+", brief)):
        cleaned = line.strip(" *.\t")
        if len(cleaned) >= 12 and re.search(
            r"\b(page|landing|dashboard|api|auth|checkout|app|site|website|order|cakes?|pastries|menu|design|copy|export)\b",
            cleaned,
            re.I,
        ):
            q, _, _ = find_exact_span(brief, cleaned[:80])
            deliverables.append(
                DeliverableItem(
                    id=f"del-{i + 1}",
                    title=cleaned[:80],
                    state="unclear" if q else "missing",
                    quote=q,
                )
            )
        if len(deliverables) >= 6:
            break

    resp = AnalyzeResponse(
        source="fallback",
        model_used=None,
        fallback_reason=reason,
        fields=fields,
        deliverables=deliverables,
        questions=questions,
    )
    return verify_response(brief, resp)