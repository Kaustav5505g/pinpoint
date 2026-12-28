import type {
  AnalyzeResponse,
  AuditField,
  ClientQuestion,
  Contradiction,
  DeliverableItem,
  FieldState,
} from "../types/audit";

/**
 * Deterministic, rule-based brief auditor. It mirrors the backend contract so the
 * workbench stays usable when no LLM backend is reachable. Every quote is a verbatim
 * slice of the brief, so spans always verify.
 */

export const FIELD_NAMES = [
  "Goal",
  "Deliverables",
  "Audience",
  "Deadline",
  "Budget",
  "Content & Assets",
  "Platform & Constraints",
  "Approval Criteria",
] as const;

type FieldName = (typeof FIELD_NAMES)[number];

interface Hit {
  start: number;
  end: number;
  text: string;
}

function tidy(text: string, start: number, end: number): Hit | null {
  while (start < end && /[\s,]/.test(text[start])) start++;
  while (end > start && /[\s,.;!?]/.test(text[end - 1])) end--;
  if (end <= start) return null;
  return { start, end, text: text.slice(start, end) };
}

function firstHit(text: string, pattern: RegExp): Hit | null {
  const re = new RegExp(pattern.source, pattern.flags.replace("g", ""));
  const m = re.exec(text);
  if (!m) return null;
  return tidy(text, m.index, m.index + m[0].length);
}

function allHits(text: string, pattern: RegExp): Hit[] {
  const re = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
  const hits: Hit[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m[0].length === 0) {
      re.lastIndex++;
      continue;
    }
    const hit = tidy(text, m.index, m.index + m[0].length);
    if (hit) hits.push(hit);
  }
  return hits;
}

function cutAt(text: string, hit: Hit, pattern: RegExp): Hit {
  const m = pattern.exec(hit.text);
  if (!m || m.index === 0) return hit;
  return tidy(text, hit.start, hit.start + m.index) ?? hit;
}

function expandLeft(text: string, hit: Hit, prefix: RegExp): Hit {
  const m = prefix.exec(text.slice(0, hit.start));
  if (!m) return hit;
  return tidy(text, m.index, hit.end) ?? hit;
}

function expandRight(text: string, hit: Hit, suffix: RegExp): Hit {
  const m = suffix.exec(text.slice(hit.end));
  if (!m) return hit;
  return tidy(text, hit.start, hit.end + m[0].length) ?? hit;
}

function sentences(text: string): Hit[] {
  return allHits(text, /[^.!?;\n]+[.!?]?/g);
}

function sentenceAround(text: string, index: number): Hit | null {
  return sentences(text).find((s) => index >= s.start && index < s.end) ?? null;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const VAGUE_RULES: [RegExp, string][] = [
  [/\b(?:nice|modern|professional|beautiful|clean|sleek|fresh)\b/i, "Subjective styling"],
  [/\b(?:soon|asap|eventually|at some point|quickly)\b/i, "Vague timeframe"],
  [/\b(?:easier|better|more engaging|user[- ]friendly)\b/i, "Unmeasurable outcome"],
  [/\b(?:maybe|perhaps|probably|kind of|sort of|something like)\b/i, "Hedged requirement"],
  [/\b(?:like other|similar to)\b/i, "Reference by comparison"],
  [/\b(?:fully[- ]featured|everything|all the features)\b/i, "Uncapped scope"],
];

function flagsIn(value: string, exclude: string[] = []): string[] {
  return VAGUE_RULES.filter(([re, flag]) => re.test(value) && !exclude.includes(flag)).map(([, flag]) => flag);
}

const QUESTIONS: Record<FieldName, { missing: string; unclear: string }> = {
  Goal: {
    missing: "What is the primary goal of this project, and how will you measure success?",
    unclear:
      "Beyond the look and feel, what measurable outcome should this project drive — for example, online orders per week?",
  },
  Deliverables: {
    missing: "Which pages, features, or integrations must be delivered at launch?",
    unclear: "Can you list the exact features required at launch, and which ones can wait for a later phase?",
  },
  Audience: {
    missing: "Who is the primary audience — location, age range, and the devices they mostly use?",
    unclear: "Who exactly are your customers, and which group matters most for this launch?",
  },
  Deadline: {
    missing: "What is the firm launch date, and is there an event driving it?",
    unclear: "What is the exact launch date, and is it fixed or flexible?",
  },
  Budget: {
    missing: "What is the approved budget range for this project?",
    unclear: "What is the maximum budget, including ongoing hosting and maintenance?",
  },
  "Content & Assets": {
    missing: "Who is providing copy, photography, and branding assets, and when will they be ready?",
    unclear: "When will copy, photography, and branding be ready, and should we budget for creating them?",
  },
  "Platform & Constraints": {
    missing:
      "Which platforms must be supported (web, mobile web, native apps), and are there accessibility or language requirements?",
    unclear: "Which accessibility standard (e.g. WCAG 2.2 AA) and which browsers or devices must be supported?",
  },
  "Approval Criteria": {
    missing: "Who gives final sign-off, and what must be true for the project to be accepted?",
    unclear: "Who is the single decision-maker for sign-off, and what are the acceptance criteria?",
  },
};

const DELIVERABLE_PATTERNS: { id: string; title: string; re: RegExp }[] = [
  {
    id: "ordering",
    title: "Online ordering",
    re: /\b(?:ordering (?:website|app|system|platform)|order(?:ing)? (?:cakes|online|pastries)|online ordering)\b/i,
  },
  {
    id: "menu",
    title: "Menu catalog",
    re: /\b(?:seasonal menu|menu catalog|product catalog|menu|show our (?:pastries|products|cakes))\b/i,
  },
  { id: "cart", title: "Shopping cart", re: /\bcart\b/i },
  { id: "checkout", title: "Checkout & payments", re: /\b(?:stripe checkout|checkout|payments?)\b/i },
  { id: "admin", title: "Admin dashboard", re: /\b(?:admin dashboard|admin panel|cms)\b/i },
  { id: "loyalty", title: "Loyalty program", re: /\b(?:loyalty points?|loyalty program|rewards)\b/i },
  { id: "delivery", title: "Delivery tracking", re: /\bdelivery tracking\b/i },
  { id: "landing", title: "Landing page", re: /\blanding page\b/i },
  { id: "multilingual", title: "Multilingual content", re: /\bmultilingual(?: \([^)]*\))?/i },
];

const MONTHS =
  "January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec";

export function analyzeBrief(brief: string, fallbackReason: string): AnalyzeResponse {
  const text = brief;
  const fields = new Map<FieldName, AuditField>();

  const set = (name: FieldName, state: FieldState, value: string, hit: Hit | null, flags: string[] = []) => {
    fields.set(name, {
      name,
      state,
      value,
      quote: hit?.text ?? null,
      span: hit ? { start: hit.start, end: hit.end } : null,
      verified: hit ? text.slice(hit.start, hit.end) === hit.text : false,
      vague_flags: [...new Set(flags)],
      question: null,
    });
  };

  // Goal
  const goalRaw = firstHit(
    text,
    /\b(?:want|need|build|create|refresh|redesign|rebuild|develop|launch|make)\b[^.!?;\n]*/i,
  );
  if (goalRaw) {
    const goalHit = cutAt(text, goalRaw, /,\s+(?:launching|due|by)\b/i);
    const [verb, ...rest] = goalHit.text.split(/\s+/);
    const verbOut = /^(?:want|need)$/i.test(verb) ? "Build" : capitalize(verb.toLowerCase());
    const core = rest
      .join(" ")
      .replace(/^(?:a|an|the)\s+/i, "")
      .split(/,\s|\s+with\b/)[0];
    const value = `${verbOut} ${core}`.slice(0, 90);
    const flags = flagsIn(goalHit.text, ["Vague timeframe"]);
    const hasArtifact = /\b(?:website|site|app|application|page|platform|store|shop|portal|dashboard)\b/i.test(
      goalHit.text,
    );
    set("Goal", flags.length || !hasArtifact ? "unclear" : "confirmed", value, goalHit, flags);
  } else {
    set("Goal", "missing", "No project goal stated", null);
  }

  // Deliverables
  const deliverables: DeliverableItem[] = [];
  let uncappedHit: Hit | null = null;
  for (const pattern of DELIVERABLE_PATTERNS) {
    const hit = firstHit(text, pattern.re);
    if (!hit) continue;
    const sentence = sentenceAround(text, hit.start);
    const sentenceFlags = sentence ? flagsIn(sentence.text, ["Vague timeframe", "Subjective styling"]) : [];
    deliverables.push({
      id: pattern.id,
      title: pattern.title,
      state: sentenceFlags.length ? "unclear" : "confirmed",
      quote: hit.text,
      span: { start: hit.start, end: hit.end },
      checked: false,
    });
  }
  deliverables.sort((a, b) => (a.span?.start ?? 0) - (b.span?.start ?? 0));
  const present = deliverables.filter((d) => d.state !== "missing");
  const has = (id: string) => present.some((d) => d.id === id);
  if (has("ordering") && !has("checkout")) {
    deliverables.push({
      id: "checkout",
      title: "Checkout & payments",
      state: "missing",
      quote: null,
      span: null,
      checked: false,
    });
  }
  if (has("ordering") && !has("admin")) {
    deliverables.push({
      id: "admin",
      title: "Order management dashboard",
      state: "missing",
      quote: null,
      span: null,
      checked: false,
    });
  }
  uncappedHit = firstHit(text, /\b(?:it must be fully[- ]featured|fully[- ]featured|all the features)\b/i);
  if (present.length) {
    const bySentence = new Map<string, { hit: Hit; count: number }>();
    for (const d of present) {
      const s = d.span ? sentenceAround(text, d.span.start) : null;
      if (!s) continue;
      const key = `${s.start}`;
      const entry = bySentence.get(key);
      if (entry) entry.count++;
      else bySentence.set(key, { hit: s, count: 1 });
    }
    const best = [...bySentence.values()].sort((a, b) => b.count - a.count)[0]?.hit ?? null;
    const flags = [
      ...present.flatMap((d) => {
        const s = d.span ? sentenceAround(text, d.span.start) : null;
        return s ? flagsIn(s.text, ["Vague timeframe", "Subjective styling"]) : [];
      }),
      ...(uncappedHit ? ["Uncapped scope"] : []),
    ];
    const missingCount = deliverables.length - present.length;
    const value =
      present.map((d) => d.title).join(", ") + (missingCount ? ` · ${missingCount} implied but unspecified` : "");
    const unclear = present.some((d) => d.state === "unclear") || Boolean(uncappedHit) || missingCount > 0;
    set("Deliverables", unclear ? "unclear" : "confirmed", value, best, flags);
  } else {
    set("Deliverables", "missing", "No concrete deliverables listed", null, uncappedHit ? ["Uncapped scope"] : []);
  }

  // Audience
  const targetHit = firstHit(text, /\btarget audience (?:is|are|includes?)\s+[^.!?;\n]+/i);
  const genericHit = firstHit(
    text,
    /\b(?:for\s+)?(?:people|customers|users|visitors|locals|residents|families|students|tourists)\b[^.!?;\n,]*/i,
  );
  if (targetHit) {
    const value = capitalize(targetHit.text.replace(/^target audience (?:is|are|includes?)\s+/i, ""));
    set("Audience", "confirmed", value, targetHit);
  } else if (genericHit) {
    const specific = /\b(?:within|aged|ages|\d)\b/i.test(genericHit.text);
    set(
      "Audience",
      specific ? "confirmed" : "unclear",
      specific ? capitalize(genericHit.text) : "General customers — not segmented",
      genericHit,
      specific ? [] : ["Undefined audience"],
    );
  } else {
    set("Audience", "missing", "No audience described", null);
  }

  // Deadline
  const absoluteDate =
    firstHit(text, new RegExp(`\\b(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,\\s*\\d{4})?`, "i")) ??
    firstHit(text, /\d{4}年\d{1,2}月\d{1,2}日/) ??
    firstHit(text, /\b\d{4}-\d{2}-\d{2}\b/) ??
    firstHit(text, /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/);
  const relativeDate = firstHit(
    text,
    /(?:\b(?:need to |must )?(?:launch|go live|be live|be ready|deliver)\s+)?\b(?:tomorrow|today|tonight|this week|next week|ASAP)\b/i,
  );
  const vagueDate = firstHit(text, /\b(?:soon|eventually|at some point|in a few (?:weeks|months)|quickly)\b/i);
  let deadlineIsRushed = false;
  if (absoluteDate) {
    const withPrefix = expandLeft(
      text,
      absoluteDate,
      /(?:\b(?:launch(?:ing)?|due|live|go live|deliver(?:ed)?|ready)\s+)?\b(?:by|before|on)\s+$/i,
    );
    set("Deadline", "confirmed", absoluteDate.text, withPrefix);
  } else if (relativeDate) {
    deadlineIsRushed = /\b(?:tomorrow|today|tonight|asap)\b/i.test(relativeDate.text);
    const word = relativeDate.text.match(/\b(?:tomorrow|today|tonight|this week|next week|ASAP)\b/i)?.[0] ?? "";
    set(
      "Deadline",
      "unclear",
      `${capitalize(word.toLowerCase())} — relative, no calendar date`,
      relativeDate,
      deadlineIsRushed ? ["Unrealistic timeline"] : ["Relative date"],
    );
  } else if (vagueDate) {
    set("Deadline", "unclear", `“${vagueDate.text}” — no date given`, vagueDate, ["Vague timeframe"]);
  } else {
    set("Deadline", "missing", "No deadline stated", null);
  }

  // Budget
  const moneyHit = firstHit(
    text,
    /(?:[$€£¥]\s?\d[\d,.]*(?:\s?[kKmM]\b)?|\b\d[\d,.]*\s?(?:USD|EUR|GBP|CAD|dollars|euros)\b)/,
  );
  const vagueBudget = firstHit(
    text,
    /\b(?:(?:don['’]t|do not|doesn['’]t)\s+have\s+a\s+(?:huge|big|large)\s+budget|(?:small|limited|tight|modest|reasonable)\s+budget|budget[- ]friendly|cheap|affordable)\b/i,
  );
  let budgetAmount: number | null = null;
  if (moneyHit) {
    let quoteHit = expandLeft(text, moneyHit, /\bbudget\s+(?:is|of)\s+$/i);
    if (quoteHit === moneyHit) quoteHit = expandRight(text, moneyHit, /^\s+budget\b/i);
    const informal = /\d\s?[kKmM]\b/.test(moneyHit.text);
    const numeric = parseFloat(moneyHit.text.replace(/[^\d.]/g, ""));
    budgetAmount = Number.isFinite(numeric) ? numeric * (/[kK]\b/.test(moneyHit.text) ? 1000 : 1) : null;
    const currency = moneyHit.text.includes("€")
      ? "EUR"
      : moneyHit.text.includes("£")
        ? "GBP"
        : moneyHit.text.includes("$")
          ? "USD assumed"
          : "";
    set(
      "Budget",
      informal ? "unclear" : "confirmed",
      `${moneyHit.text}${currency ? ` · ${currency}` : ""}`,
      quoteHit,
      informal ? ["Informal currency"] : [],
    );
  } else if (vagueBudget) {
    set("Budget", "unclear", "Limited, but no figure given", vagueBudget, ["Unquantified budget"]);
  } else {
    set("Budget", "missing", "No budget stated", null);
  }

  // Content & Assets
  const contentNegRaw = firstHit(
    text,
    /\b(?:don['’]t|do not|haven['’]t|have not|no|without)\b[^.!?;\n]*\b(?:copy|content|branding|photos|images|assets|logo)\b[^.!?;\n]*/i,
  );
  const contentNeg = contentNegRaw ? cutAt(text, contentNegRaw, /,\s*(?:and|but)\b/i) : null;
  const contentPos = firstHit(
    text,
    /\b(?:copy|content|branding|photos|images|assets|logo)\b[^.!?;\n]*\b(?:provided|supplied|ready|delivered)\b[^.!?;\n]*/i,
  );
  if (contentNeg) {
    set("Content & Assets", "unclear", "Client has no copy or branding ready", contentNeg, ["Assets not ready"]);
  } else if (contentPos) {
    set("Content & Assets", "confirmed", capitalize(contentPos.text), contentPos);
  } else {
    set("Content & Assets", "missing", "No content ownership stated", null);
  }

  // Platform & Constraints
  const platformTokens: { label: string; re: RegExp }[] = [
    { label: "Responsive", re: /\bresponsive\b/i },
    { label: "Mobile browsers", re: /\bmobile browsers?\b/i },
    { label: "Mobile", re: /\bmobile\b/i },
    { label: "Web", re: /\bweb\b/i },
    { label: "iOS", re: /\biOS\b/ },
    { label: "Android", re: /\bAndroid\b/ },
    { label: "Accessibility", re: /\b(?:accessible|accessibility|WCAG(?:\s?\d(?:\.\d)?)?(?:\s?AA?A?)?)\b/i },
    { label: "Multilingual", re: /\bmultilingual(?: \([^)]*\))?/i },
  ];
  const platformHits = platformTokens
    .map((t) => ({ label: t.label, hit: firstHit(text, t.re) }))
    .filter((t): t is { label: string; hit: Hit } => t.hit !== null);
  const platformLabels = platformHits
    .map((t) => t.label)
    .filter((label, _, all) => !(label === "Mobile" && all.includes("Mobile browsers")));
  if (platformHits.length) {
    const counts = new Map<number, { hit: Hit; count: number }>();
    for (const t of platformHits) {
      const s = sentenceAround(text, t.hit.start);
      if (!s) continue;
      const entry = counts.get(s.start);
      if (entry) entry.count++;
      else counts.set(s.start, { hit: s, count: 1 });
    }
    const best = [...counts.values()].sort((a, b) => b.count - a.count)[0]?.hit ?? null;
    const flags: string[] = [];
    if (platformLabels.includes("Accessibility") && !/\bWCAG\b/i.test(text)) flags.push("Accessibility standard unspecified");
    if (platformLabels.includes("iOS") && platformLabels.includes("Android")) flags.push("Two native platforms");
    set("Platform & Constraints", "confirmed", platformLabels.join(" · "), best, flags);
  } else {
    set("Platform & Constraints", "missing", "No platforms or constraints stated", null);
  }

  // Approval Criteria
  const approvalNeg = firstHit(
    text,
    /\b(?:haven['’]t|have not|not yet|undecided|unsure)\b[^.!?;\n]*?\b(?:sign[- ]?off|approv\w*)\b(?:\s+yet)?/i,
  );
  const approvalPos = firstHit(text, /[^.!?;\n]*\b(?:sign[- ]?off|approv(?:al|e|ed|er))\b[^.!?;\n]*/i);
  if (approvalNeg) {
    set("Approval Criteria", "unclear", "Approver not yet decided", approvalNeg, ["Undecided approver"]);
  } else if (approvalPos) {
    const named =
      /\b[A-Z][a-zà-ÿ]+ [A-Z][a-zà-ÿ]+\b/.test(approvalPos.text.slice(1)) ||
      /\b(?:owner|manager|director|ceo|founder|lead)\b/i.test(approvalPos.text);
    set(
      "Approval Criteria",
      named ? "confirmed" : "unclear",
      capitalize(approvalPos.text),
      approvalPos,
      named ? [] : ["Approver unnamed"],
    );
  } else {
    set("Approval Criteria", "missing", "No approver or acceptance criteria", null);
  }

  // Contradictions
  const contradictions: Contradiction[] = [];
  const get = (name: FieldName) => fields.get(name)!;
  const confirmedDeliverables = present.filter((d) => d.state === "confirmed");
  const nativeBoth = /\biOS\b[^.!?;\n]*\bAndroid\b/.test(text);
  if (budgetAmount !== null && budgetAmount < 3000 && (confirmedDeliverables.length >= 3 || nativeBoth)) {
    contradictions.push({
      fields: ["Budget", "Deliverables"],
      summary: `A ${get("Budget").value.split(" · ")[0]} budget is unlikely to cover ${present.length} deliverables${
        nativeBoth ? " across native iOS and Android apps" : ""
      }.`,
      quotes: [get("Budget").quote, get("Deliverables").quote].filter((q): q is string => Boolean(q)),
    });
  }
  if (deadlineIsRushed && present.length >= 2) {
    contradictions.push({
      fields: ["Deadline", "Deliverables"],
      summary: `The launch date leaves no build time for ${present.length} separate deliverables.`,
      quotes: [get("Deadline").quote, get("Deliverables").quote].filter((q): q is string => Boolean(q)),
    });
  }
  if (uncappedHit && contentNeg) {
    contradictions.push({
      fields: ["Content & Assets", "Deliverables"],
      summary: "A fully featured product is expected, but no copy or branding exists yet.",
      quotes: [contentNeg.text, uncappedHit.text],
    });
  }
  if (approvalNeg && deadlineIsRushed) {
    contradictions.push({
      fields: ["Approval Criteria", "Deadline"],
      summary: "Launch is imminent, yet no one has been named to approve it.",
      quotes: [approvalNeg.text, get("Deadline").quote].filter((q): q is string => Boolean(q)),
    });
  }

  // Questions
  const conflicted = new Set(contradictions.flatMap((c) => c.fields));
  const critical: FieldName[] = ["Goal", "Deliverables", "Deadline", "Budget", "Approval Criteria"];
  const questions: ClientQuestion[] = [];
  for (const name of FIELD_NAMES) {
    const field = get(name);
    let question: string | null = null;
    let priority: ClientQuestion["priority"] = "low";
    if (field.state === "missing") {
      question = QUESTIONS[name].missing;
      priority = critical.includes(name) ? "high" : "medium";
    } else if (field.state === "unclear") {
      question =
        name === "Deadline" && deadlineIsRushed
          ? "Launching this quickly isn't feasible for the stated scope — what is the earliest realistic date, and is a specific event driving it?"
          : QUESTIONS[name].unclear;
      priority = conflicted.has(name) ? "high" : "medium";
    } else if (field.vague_flags.length) {
      question = QUESTIONS[name].unclear;
      priority = "low";
    }
    field.question = question;
    if (question) questions.push({ id: `q-${name.toLowerCase().replace(/[^a-z]+/g, "-")}`, field_name: name, priority, question });
  }
  contradictions.forEach((c, i) => {
    const pair = c.fields.join(" × ");
    const question =
      pair === "Budget × Deliverables"
        ? `Which features are essential at launch given the ${get("Budget").value.split(" · ")[0]} budget — or can the budget grow to cover ${present.map((d) => d.title.toLowerCase()).join(", ")}?`
        : pair === "Deadline × Deliverables"
          ? "Which single feature must be live first, and can the rest move to a phased release?"
          : pair === "Content & Assets × Deliverables"
            ? "Should copywriting and branding be produced as part of this project, and how does that change the “fully featured” expectation?"
            : "Who can approve a release on this timeline, and what must they see before launch?";
    questions.push({ id: `q-conflict-${i}`, field_name: pair, priority: "high", question });
  });
  const rank = { high: 0, medium: 1, low: 2 };
  questions.sort((a, b) => rank[a.priority] - rank[b.priority]);

  return {
    source: "fallback",
    model_used: null,
    fallback_reason: fallbackReason,
    fields: FIELD_NAMES.map((name) => get(name)),
    deliverables,
    questions,
    contradictions,
  };
}
