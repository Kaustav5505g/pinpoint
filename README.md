![Pinpoint — Brief Audit Workbench](assets/pinpoint-logo.png)

![Pinpoint — Brief Audit Workbench](assets/pinpoint-logo.png)

# Pinpoint

**Brief Audit Workbench** — A split-view project-brief auditor that pairs a client's brief with structured, evidence-backed breakdowns.

## What Pinpoint Does

Pinpoint is a split-view project-brief auditor that pairs a client's brief with a structured, evidence-backed breakdown of what is confirmed, unclear, or missing across its locked eight-field contract:

- Goal
- Deliverables
- Audience
- Deadline
- Budget
- Content & Assets
- Platform & Constraints
- Approval Criteria

It runs as a single-service FastAPI application. FastAPI serves `/api/health` and `/api/analyze` and, when `frontend/dist/` exists, serves the Vite build at `/` with SPA fallback routing.

## Quickstart

### 1. Install Python dependencies

From the repository root:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. Configure environment variables

Create a local environment file from the tracked template:

```powershell
Copy-Item .env.example .env
```

Replace the key placeholder in `.env`.

**Note:** `.env` is ignored by Git. The backend reads process environment variables directly; it does not load `.env` automatically, and `python-dotenv` is not installed.

### 3. Build the frontend

Navigate to `frontend/` and install dependencies:

```powershell
npm install
npm run build
```

If the global `npm` launcher fails in this Windows environment, use Node's bundled npm CLI:

```powershell
$npm = "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js"
Push-Location "frontend"
node $npm install
node $npm run build
Pop-Location
```

The bundled-CLI production build and TypeScript check have been verified. `npm install` is only needed when restoring dependencies.

### 4. Start the integrated application

From the repository root:

```powershell
$env:NVIDIA_API_KEY = "nvapi-your-key-here"
$env:NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"

uvicorn backend.main:app --host 127.0.0.1 --port 8003
```

Replace the key placeholder with a valid NVIDIA API key.

For deterministic fallback mode, leave `NVIDIA_API_KEY` unset.

Open the application:

```text
http://127.0.0.1:8003/
```

**Important:** Use the FastAPI service for integrated audit/API checks. The standalone Vite preview on `:4173` does not proxy `/api/*`.

## Architecture

| Component | Responsibility |
|---|---|
| `backend/schemas.py` | Defines response models and locked `FIELD_NAMES`. |
| `backend/verifier.py` | Grounds quotes in the submitted brief, computes spans, flags vague language, and normalizes responses to all eight fields. |
| `backend/fallback.py` | Provides deterministic, rule-based extraction and clarifying questions when the model is unavailable. |
| `backend/extractor.py` | Calls NVIDIA NIM when configured and returns fallback results for missing keys or handled request, timeout, and response errors. |
| `backend/main.py` | Defines API endpoints and conditionally serves `frontend/dist/`, including SPA fallback routing. |
| `frontend/src/` | Renders the workbench, responsive evidence cards, visible source/fallback status, and active span navigation. |
| `frontend/src/lib/spans.ts` | Maps backend code-point offsets to browser UTF-16 offsets so preceding emoji do not break highlighting. |
| `frontend/src/lib/segments.ts` | Expands display highlights to word boundaries without changing the exact quote or source range. |

## Verification Invariants

For every non-null verified quote span, the server uses a half-open, zero-based code-point range `[start, end)` and checks:

```python
0 <= start <= end <= len(brief)
brief[start:end] == quote
```

In the UI, highlights are expanded visually to clean word boundaries when needed. The card retains the exact quote and original code-point range and notes when the highlight was extended.

The UI also reports a span mismatch instead of presenting it as a verified match.

An unverified or vague field cannot remain in the `confirmed` state.

## Model & API

The primary model is NVIDIA NIM:

```text
nvidia/nemotron-3.5-lightning-30b-a3b
```

It can be configured through the `NVIDIA_MODEL` environment variable.

### Model execution and fallback behavior

| Condition | Behavior |
|---|---|
| Valid API key and successful response | Uses NVIDIA NIM (`source: "llm"`). |
| Missing `NVIDIA_API_KEY` | Immediately selects deterministic fallback. |
| Network or HTTP errors | Selects fallback. |
| Request timeout | Selects fallback. |
| Response parsing or validation errors | Selects fallback. |

Fallback responses set:

```json
{
  "source": "fallback",
  "fallback_reason": "..."
}
```

Successful model responses use:

```json
{
  "source": "llm",
  "model_used": "nvidia/nemotron-3.5-lightning-30b-a3b"
}
```

## AI Tool Disclosure

- v0 was used for frontend scaffolding.
- GitHub Copilot and other LLM coding assistants supported drafting and debugging.
- AI-assisted output was manually reviewed.

Client briefs are sent to NVIDIA NIM only when an API key is configured. The local fallback does not make that external API call.

**Security:** Never commit `.env` files or secret tokens.

## Testing & Verification Evidence

`tests/fixtures.json` contains six representative briefs:

1. `vague-bakery`
2. `clear-spec`
3. `contradictory-timeline-budget`
4. `emoji-and-unicode`
5. `prompt-injection`
6. `catering-inquiry`

### Round 2 Verification

**1. Fallback and span invariants**

A local CLI quick-check was reported passing across all six fixtures:

- All eight fields were present.
- All spans were in bounds.
- Every verified span matched its corresponding quote.
- No unverified field remained in the `confirmed` state.

A reusable CLI/CI regression runner is not checked in yet.

**2. Production build**

The production build passed using Node's bundled `npm-cli.js`.

This runs:

```powershell
tsc --noEmit
vite build
```

**3. Single-service fallback**

A local browser audit through FastAPI with `NVIDIA_API_KEY` unset showed:

- The complete eight-field result.
- `Fallback · rule-based` status.
- `NVIDIA_API_KEY not set` fallback reason.

`/api/health` has not been separately smoke-tested.

**4. Responsive layout and navigation**

Browser checks at the following viewport widths showed no horizontal overflow in the page, audit pane, grid, or cards:

- 390px
- 1280px
- 1920px

The two-column field grid appears at the widest viewport.

Card/highlight navigation successfully set active focus and scrolled between evidence and the brief.

**5. Unicode spans**

A local brief containing an emoji before quoted evidence retained the correct exact quote and highlight using code-point-to-UTF-16 mapping.

### Remaining Verification Tasks

- [ ] Live LLM mode with a valid NVIDIA API key.
- [ ] Runtime tests for rejected-key, network, and timeout fallback.
- [ ] Deployed application URL.
- [ ] Demo video.
- [ ] Final proof screenshots.

## Repository Hygiene

`.gitignore` excludes:

- `.env`
- `.env.*`
- `frontend/dist/`
- `frontend/node_modules/`

The configuration allows `.env.example` to remain tracked.

Unused v0 placeholder assets have been removed from `frontend/public/`.

## Round 2 Proof

Compressed screenshots have not yet been added.

When ready, add the following captures under `docs/screenshots/`:

| Screenshot | Description |
|---|---|
| `workbench-desktop.png` | FastAPI-served workbench with audit cards and status indicators. |
| `span-emoji-highlight.png` | Emoji-aware evidence highlight and active navigation. |
| `mobile-390px.png` | Narrow viewport demonstrating no horizontal overflow. |

## Round 1 → Round 2 Changes

Round 1 proposed a project-brief auditor with deterministic quote/span grounding and fallback support.

Round 2 delivers:

- Backend foundation: schemas, verifier, fallback, NVIDIA NIM extractor, and FastAPI endpoints.
- Six representative test fixtures.
- Integrated single-service Vite/React audit UI.
- Responsive evidence cards.
- Visible fallback status.
- Emoji-aware span highlighting.
- Frontend offset handling and production build verification.

### Team Lunatic — Round 2 Ownership

**Kaustav Paul** — Sole Round 2 contributor.

Responsibilities included:

- Backend schemas.
- Span verification.
- Deterministic fallback implementation.
- NVIDIA NIM integration.
- FastAPI application serving.
- Test fixtures.
- Frontend UI and offset handling.
- Build workaround.
- Documentation.

## Exact 3 Improvements for Round 3

1. **Brief Version Diffing** — Add diffing across brief edits so users can identify which extracted facts have changed.
2. **Cross-field Contradiction Detection** — Improve detection of inconsistencies between different fields in a project brief.
3. **Automated Regression Reporting** — Add automated fixture/span regression reporting through CI or a repeatable CLI.

---

<p align="center">
  <b>Pinpoint — Turn project briefs into evidence-backed clarity.</b>
</p>
