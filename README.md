![Pinpoint](assets/pinpoint-logo.png)

# Pinpoint

Pinpoint is an evidence-backed project brief auditing tool that transforms unstructured client requirements into a structured breakdown of confirmed details, ambiguities, missing information, and actionable follow-up questions.

Split-view project-brief auditor that pairs a client brief with evidence-backed extraction across eight fields: `Goal`, `Deliverables`, `Audience`, `Deadline`, `Budget`, `Content & Assets`, `Platform & Constraints`, and `Approval Criteria`.

## Architecture

Single-service FastAPI application:

- `GET /api/health` — Health check.
- `POST /api/analyze` — Brief audit endpoint.
- `/` — Serves `frontend/dist/` with SPA fallback when built.

| Path | Responsibility |
|---|---|
| `backend/schemas.py` | Response models and locked `FIELD_NAMES`. |
| `backend/verifier.py` | Quote grounding, span validation, vagueness checks, and normalization. |
| `backend/fallback.py` | Deterministic rule-based extraction and follow-up questions. |
| `backend/extractor.py` | NVIDIA NIM client with fallback on missing key, request/HTTP errors, timeouts, and invalid responses. |
| `backend/main.py` | API routes and conditional `frontend/dist/` serving. |
| `frontend/src/` | Audit workbench, evidence cards, status indicators, and span navigation. |
| `frontend/src/lib/spans.ts` | Maps backend code-point offsets to browser UTF-16 offsets. |
| `frontend/src/lib/segments.ts` | Expands display highlights to word boundaries without altering verified ranges. |

## Quickstart

### Backend

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

`.env` is gitignored; the backend reads process environment variables directly (no `python-dotenv`).

### Frontend build

PowerShell
```powershell
cd frontend
npm install
npm run build
```

Windows bundled-CLI fallback (runs `tsc --noEmit` and `vite build`):

PowerShell
```powershell
$npm = "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js"
Push-Location "frontend"
node $npm install
node $npm run build
Pop-Location
```

### Integrated run

PowerShell
```powershell
$env:NVIDIA_API_KEY = "nvapi-your-key-here"
$env:NVIDIA_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"
uvicorn backend.main:app --host 127.0.0.1 --port 8003
```

For deterministic fallback mode, unset `NVIDIA_API_KEY` (`Remove-Item Env:NVIDIA_API_KEY -ErrorAction SilentlyContinue`) and open `http://127.0.0.1:8003/`. Vite preview on `:4173` does not proxy `/api/*`.

### Dev mode

PowerShell
```powershell
# Terminal 1
uvicorn backend.main:app --host 127.0.0.1 --port 8003 --reload

# Terminal 2
cd frontend
npm run dev
```

Open `http://localhost:5173/` (proxies `/api` to `:8003` via `frontend/vite.config.ts`).

## Invariants & Fallback Contract

- Verified spans use zero-based, half-open code-point ranges `[start, end)` where `0 <= start <= end <= len(brief)` and `brief[start:end] == quote`.
- Word-boundary highlight expansion is display-only; original quotes, ranges, and span mismatches are preserved and surfaced.
- Unverified or vague fields cannot stay `confirmed`.
- Default model: `nvidia/nemotron-3.5-lightning-30b-a3b` (`NVIDIA_MODEL`). Missing key, network/HTTP errors, timeouts, or parse/validation failures return `source: "fallback"` with `fallback_reason` and make no external call. Valid responses return `source: "llm"` with `model_used`.

## Testing & Repository Hygiene

Fixtures in `tests/fixtures.json`: `vague-bakery`, `clear-spec`, `contradictory-timeline-budget`, `emoji-and-unicode`, `prompt-injection`, `catering-inquiry`.

- Verified: six-fixture CLI span/invariant check, `tsc --noEmit` + `vite build`, FastAPI fallback audit (`Fallback · rule-based`), and `390px` / `1280px` / `1920px` overflow and navigation checks.
- `.gitignore` excludes `.env`, `.env.*`, `frontend/dist/`, and `frontend/node_modules/` (keeps `.env.example`).

## Ownership & Roadmap

- **Owner:** Kaustav Paul (Team Lunatic).
- **Round 3 targets:** Brief version diffing, cross-field contradiction detection, and automated fixture/span regression reporting.
