# Pinpoint

## What Pinpoint Does & Quickstart

Pinpoint is a split-view project-brief auditor: it is designed to show a client's brief alongside a structured, evidence-backed view of what is known, unclear, or missing. Its locked eight-field contract is `Goal`, `Deliverables`, `Audience`, `Deadline`, `Budget`, `Content & Assets`, `Platform & Constraints`, and `Approval Criteria`. The current checkout contains the FastAPI backend; the frontend source/build and deployed experience are still pending.

### Run locally

1. Install Python dependencies from the repository root:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. Configure `NVIDIA_API_KEY` (keep the real key out of Git). A local `.env` file can contain:

   ```dotenv
   NVIDIA_API_KEY=your_nvidia_api_key
   ```

   The backend does not load `.env` automatically, and `python-dotenv` is not a dependency. Use the manual PowerShell environment export below before starting the server:

   ```powershell
   $env:NVIDIA_API_KEY = "your_nvidia_api_key"
   ```

3. Build the frontend from `frontend/`, then start the server from the repository root:

   ```powershell
   cd frontend
   npm install
   npm run build
   cd ..
   uvicorn backend.main:app --reload --port 8000
   ```

   The `frontend/` directory in this checkout does not yet contain `package.json`, so its install/build commands are pending frontend integration. The API can run without a frontend build.

FastAPI exposes `/api/health` and `/api/analyze`. When `frontend/dist/` exists, the same service serves the frontend at `/` (and its assets) while keeping the API under `/api/*`; a separate frontend server is not required for the built app.

## Architecture & Verification Invariants

- `backend/schemas.py` defines the response models and the locked `FIELD_NAMES` list.
- `backend/verifier.py` grounds extracted quotes in the original brief, computes spans, flags vague language, and normalizes the response to all eight fields.
- `backend/fallback.py` supplies deterministic, rule-based extraction and clarifying questions when the model is unavailable.
- `backend/extractor.py` calls NVIDIA NIM when configured, parses the response, and falls back on missing credentials or handled request/timeout/response errors.
- `backend/main.py` defines the FastAPI endpoints and conditionally serves `frontend/dist/` from the same service.

For every non-null quote span, the server verifies the half-open range `[start, end)` against the submitted brief:

```text
0 <= start <= end <= len(brief)
brief[start:end] == quote
```

An unverified field cannot remain `confirmed`; a field with detected vague language is also downgraded from `confirmed`. Missing evidence is represented as unclear or missing rather than a grounded confirmation.

## Model, API & AI Tool Disclosure

The primary model is NVIDIA NIM `nvidia/nemotron-3.5-lightning-30b-a3b` (configurable with `NVIDIA_MODEL`). Without `NVIDIA_API_KEY`, analysis uses the deterministic fallback and returns `source: "fallback"` with a `fallback_reason`. Handled network, timeout, or response parsing/validation failures also use that fallback. Successful model responses are marked `source: "llm"`.

Frontend scaffolding with v0 is planned; frontend integration is pending in this checkout. GitHub Copilot was used as a coding assistant. Generated and assisted work is subject to manual review; the server-side verification invariants and fixture checks are used to validate extraction output. Client briefs are sent to NVIDIA NIM only when an API key is configured; the local fallback does not require that call.

## Test & Verification Evidence

`tests/fixtures.json` contains six representative briefs:

- `vague-bakery`
- `clear-spec`
- `contradictory-timeline-budget`
- `emoji-and-unicode`
- `prompt-injection`
- `catering-inquiry`

A local CLI quick-check ran the deterministic fallback against all six fixtures and checked that every response contains the locked eight fields, every non-null field/deliverable span is in bounds and matches its quote, and an unverified field is not `confirmed`. The reported check passed. A repeatable regression command/CI job is not yet checked in.

The backend has been run locally with Uvicorn at `127.0.0.1:8000`. Individual `/api/health` and `/api/analyze` live smoke logs are pending. Frontend build/deployment, a deployed link, and a demo video are also pending.

## Round 1 → Round 2 Changes & Per-Member Contributions

Round 1 proposed a project-brief auditor with deterministic quote/span grounding and fallback support. Round 2 turns that proposal into a working backend foundation: a fixed response contract, quote verifier, rule-based fallback, NVIDIA NIM extractor, FastAPI health/analyze endpoints, and six fixture briefs. The frontend integration and deployed, end-to-end experience remain outstanding in this checkout.

**Team lunatic — Round 2 ownership**

- **Kaustav Paul:** sole Round 2 contributor; backend schemas, span verifier, fallback, NIM extractor, FastAPI entrypoint, fixtures, and frontend integration/documentation.

## Exact 3 Improvements for Round 3

1. Add diffing across brief edits so users can see which extracted facts changed.
2. Improve cross-field contradiction detection.
3. Add automated fixture/span regression reporting in CI or a repeatable CLI.
