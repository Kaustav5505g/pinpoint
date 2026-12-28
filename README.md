<p>
  <img src="./assets/pinpoint-logo.png" alt="Pinpoint logo" width="180" />
</p>

# Pinpoint
**Brief Audit Workbench** — split-view project-brief auditor that pairs a client's brief with structured, evidence-backed breakdowns.

# Pinpoint

## What Pinpoint Does & Quickstart

Pinpoint is a split-view project-brief auditor that pairs a client's brief with a structured, evidence-backed breakdown of what is confirmed, unclear, or missing across its locked eight-field contract: `Goal`, `Deliverables`, `Audience`, `Deadline`, `Budget`, `Content & Assets`, `Platform & Constraints`, and `Approval Criteria`. It runs as a single-service FastAPI application: FastAPI serves `/api/health` and `/api/analyze`, and, when `frontend/dist/` exists, serves the Vite build at `/` with SPA fallback routing.

### Run locally

1. Install Python dependencies from the repository root:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. Create a local environment file from the tracked template and replace its key placeholder:

   ```powershell
   Copy-Item .env.example .env
   ```

   `.env` is ignored by Git. The backend reads process environment variables directly; it does not load `.env` automatically, and `python-dotenv` is not installed.

3. Install/build the frontend from `frontend/`:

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

4. From the repository root, export the settings and launch the integrated service:

   ```powershell
   $env:NVIDIA_API_KEY = "nvapi-your-key-here"
   $env:NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"
   uvicorn backend.main:app --host 127.0.0.1 --port 8001
   ```

   Replace the key placeholder with a valid key. For deterministic fallback mode, leave `NVIDIA_API_KEY` unset. Open `http://127.0.0.1:8001/`. Use the FastAPI service for integrated audit/API checks; the standalone Vite preview on `:4173` does not proxy `/api/*`.

## Architecture & Verification Invariants

- `backend/schemas.py` defines the response models and locked `FIELD_NAMES`.
- `backend/verifier.py` grounds quotes in the submitted brief, computes spans, flags vague language, and normalizes responses to all eight fields.
- `backend/fallback.py` supplies deterministic, rule-based extraction and clarifying questions when the model is unavailable.
- `backend/extractor.py` calls NVIDIA NIM when configured and returns the fallback for a missing key or handled request, timeout, and response errors.
- `backend/main.py` defines the API endpoints and conditionally serves `frontend/dist/`, including the SPA fallback route.
- `frontend/src/` renders the workbench, responsive evidence cards, visible source/fallback status, and active span navigation.
- `frontend/src/lib/spans.ts` maps backend code-point offsets to browser UTF-16 offsets so preceding emoji do not break highlighting. `frontend/src/lib/segments.ts` expands display highlights to word boundaries without changing the exact quote or source range.

For each non-null verified quote span, the server uses the half-open, zero-based code-point range `[start, end)` and checks:

```text
0 <= start <= end <= len(brief)
brief[start:end] == quote
```

In the UI, highlights are expanded visually to clean word boundaries when needed; the card retains the exact quote and original code-point range and notes when the highlight was extended. The UI also reports a span mismatch instead of presenting it as a verified match. An unverified or vague field cannot stay `confirmed`.

## Model, API & AI Tool Disclosure

The primary model is NVIDIA NIM `nvidia/nemotron-3.5-lightning-30b-a3b` (configurable with `NVIDIA_MODEL`). A missing `NVIDIA_API_KEY` immediately selects deterministic fallback and sets `source: "fallback"` plus `fallback_reason`. Handled network/HTTP errors, timeouts, and response parsing/validation errors also select fallback. Successful model responses use `source: "llm"` and report `model_used`.

v0 was used for frontend scaffolding. GitHub Copilot and other LLM coding assistants supported drafting and debugging; assisted output was manually reviewed. Client briefs are sent to NVIDIA NIM only when an API key is configured; the local fallback does not make that call. Never commit `.env` or secret tokens.

## Test & Verification Evidence

`tests/fixtures.json` contains six representative briefs:

- `vague-bakery`
- `clear-spec`
- `contradictory-timeline-budget`
- `emoji-and-unicode`
- `prompt-injection`
- `catering-inquiry`

Round 2 checks and evidence:

- **Fallback and span invariants:** A local CLI quick-check was reported passing across all six fixtures: all eight fields, in-bounds spans matching their quotes, and no `confirmed` state on unverified fields. A reusable CLI/CI regression runner is not checked in yet.
- **Production build:** `node $npm run build` passed using Node's bundled `npm-cli.js`; this runs `tsc --noEmit` and `vite build`.
- **Single-service fallback:** A local browser audit through FastAPI with `NVIDIA_API_KEY` unset showed the eight-field result, `Fallback · rule-based`, and `NVIDIA_API_KEY not set`. `/api/health` has not been separately smoke-tested.
- **Responsive layout and navigation:** Browser checks at `390px`, `1280px`, and `1920px` showed no horizontal overflow in the page, audit pane, grid, or cards. The two-column field grid appears at the widest viewport. Card/highlight navigation set active focus and scrolled between evidence and the brief.
- **Unicode spans:** A local brief with an emoji before quoted evidence retained the correct exact quote and highlight using code-point-to-UTF-16 mapping.
- **Still pending:** Live LLM mode with a valid key, runtime tests for rejected-key/network/timeout fallback, deployed URL, demo video, and final proof screenshots.

Repository hygiene: `.gitignore` excludes `.env`, `.env.*`, `frontend/dist/`, and `frontend/node_modules/`, while allowing `.env.example`. The unused v0 placeholder assets have been removed from `frontend/public/`.

## Round 2 Proof

Compressed screenshots have not yet been added. Add captures under `docs/screenshots/` when ready:

- `docs/screenshots/workbench-desktop.png` — FastAPI-served workbench with audit cards and status indicators.
- `docs/screenshots/span-emoji-highlight.png` — Emoji-aware evidence highlight and active navigation.
- `docs/screenshots/mobile-390px.png` — Narrow viewport with no horizontal overflow.

## Round 1 → Round 2 Changes & Per-Member Contributions

Round 1 proposed a project-brief auditor with deterministic quote/span grounding and fallback support. Round 2 delivers the backend foundation (schemas, verifier, fallback, NIM extractor, and FastAPI endpoints), six fixtures, and the integrated single-service Vite/React audit UI with responsive evidence cards, visible fallback status, and emoji-aware span highlighting.

**Team lunatic — Round 2 ownership**

- **Kaustav Paul:** sole Round 2 contributor; backend schemas, span verifier, fallback, NIM extractor, FastAPI serving, fixtures, frontend UI/offset polish, build workaround, and documentation.

## Exact 3 Improvements for Round 3

1. Add diffing across brief edits so users can see which extracted facts changed.
2. Improve cross-field contradiction detection.
3. Add automated fixture/span regression reporting in CI or a repeatable CLI.
