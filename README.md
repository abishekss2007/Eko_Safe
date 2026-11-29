<div align="center">

<img src="frontend/public/icons/icon-192.png" width="88" alt="EkoSafe logo" />

# EkoSafe

**Your family's GenAI assistant for winter smog.**
Live air alerts, low-emission routines, indoor air hacks and greener choices, tailored to your place and lifestyle, with the impact of every choice explained.

**[Open the live app → ekosafe.vercel.app](https://ekosafe.vercel.app)** &nbsp;·&nbsp;
**[Download the Android app](https://github.com/abishekss2007/Eko_Safe/releases/latest/download/ekosafe.apk)** &nbsp;·&nbsp;
[Try the 60-second demo](https://ekosafe.vercel.app/app?demo=1)

[![Live app](https://img.shields.io/badge/live-ekosafe.vercel.app-7c3aed)](https://ekosafe.vercel.app)
[![CI](https://github.com/abishekss2007/Eko_Safe/actions/workflows/ci.yml/badge.svg)](https://github.com/abishekss2007/Eko_Safe/actions/workflows/ci.yml)
[![Android app](https://github.com/abishekss2007/Eko_Safe/actions/workflows/android.yml/badge.svg)](https://github.com/abishekss2007/Eko_Safe/actions/workflows/android.yml)
![Backend tests](https://img.shields.io/badge/backend%20tests-222%20passing-2ea44f)
![Coverage](https://img.shields.io/badge/coverage-96%25-2ea44f)
![Frontend tests](https://img.shields.io/badge/frontend%20tests-94%20passing-2ea44f)
[![CodeQL](https://github.com/abishekss2007/Eko_Safe/actions/workflows/codeql.yml/badge.svg)](https://github.com/abishekss2007/Eko_Safe/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<img src="docs/screenshots/today-desktop.jpg" width="820" alt="EkoSafe Today page on a laptop: Delhi, 13 degrees and fog, NAQI 324 Very Poor, hourly forecast with PM2.5 per hour" />

</div>

> **Demo account:** `demo@ekosafe.app` / `EkoSafe-Demo-2026` (or tap **Log in to the demo account** on the log-in page). It holds a sample family: Dadi with COPD, Aarav with asthma, Meera who is pregnant, and Raj. No sign-up is needed to look around: **Continue as a guest** works too.

---

## Contents

- [The problem](#the-problem)
- [What EkoSafe is](#what-ekosafe-is)
- [How it meets the brief](#how-it-meets-the-brief)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [How the AI is kept honest](#how-the-ai-is-kept-honest)
- [Tech stack](#tech-stack)
- [Quality, security and accessibility](#quality-security-and-accessibility)
- [Run it yourself](#run-it-yourself)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Formulas and sources](#formulas-and-sources)

---

## The problem

Every winter, cold and still air traps smoke and dust over North Indian cities. The air quality index passes 400, and the people most at risk (grandparents with COPD, children with asthma, pregnant mothers) are the least likely to read an AQI chart. Families need plain answers, not numbers: *Is it safe to go out? When? What should each of us do? What can we change, and does it actually help?*

## What EkoSafe is

EkoSafe is one product on two surfaces:

| | **Web app** | **Mobile app** |
|---|---|---|
| Where | [ekosafe.vercel.app](https://ekosafe.vercel.app) on any browser | Android APK ([download](https://github.com/abishekss2007/Eko_Safe/releases/latest/download/ekosafe.apk)), or install the web app from the browser (PWA) on Android and iPhone |
| Layout | Floating glass sidebar, two-column pages for laptops and desktops | Phone-first night-sky design, curved bottom tab bar with a round **Ask AI** button |
| Works offline | Service worker keeps the app shell and the last air reading | Same, plus an offline page that can still call 108 and 112 |
| Accounts | Guest mode, or a free account to save the family and join communities | Same account, same data |

Both surfaces share one React codebase and one FastAPI backend, so every feature below works everywhere.

**Design principle: code calculates, Gemini explains.** Every number (air quality index, risk tier, best time to go out, CO₂ and PM2.5 saved) comes from deterministic, tested Python. Google Gemini turns those verified numbers into calm, personal advice in five languages, and the server rejects any AI reply that invents a number.

## How it meets the brief

> *"Urban Air Quality Assistant: a GenAI-powered assistant helping families and communities navigate winter smog; suggest low-emission routines, indoor air hacks and sustainable alternatives tailored to location and lifestyle, clearly explaining the impact of choices."*

| Brief | What EkoSafe does |
|---|---|
| **GenAI-powered assistant** | **Ask EkoSafe AI**: a Gemini chat that answers with today's air for your place, your family's risk levels and your lifestyle, gives up to four actions each with its impact, and suggests follow-up questions. Gemini also writes the daily plan, family alerts, community bulletins and civic letters. |
| **Families** | **Family Health Shield**: a risk tier for each family member (age, asthma, COPD, heart disease, pregnancy), personal stay-safe steps, the doctor's care note, notifications at High risk and a one-tap **SOS** with 108/112 and a 30-second doctor handoff script. |
| **Communities** | **Clean-air circles** for a housing society, street or school: an invite code, one shared alert and plan, an AI group bulletin, and collective pledges (no burning, shared trips, engine off) with weekly tallies and CO₂ saved. Plus an **RWA / ward-office letter drafter**. |
| **Navigate winter smog** | Live CPCB NAQI for any place on Earth, a **winter smog-trap detector** (cold + still air + high PM2.5), hourly and weekly forecasts with PM2.5, the **best 2-hour window** to go out, and a weather and air **history** back to 1991. |
| **Low-emission routines** | **Your low-emission routine**: from *About your day* (commute, exercise, cooking fuel, generator, waste burning) it moves exercise into the clean window, suggests cleaner travel modes and times, and lists switches. The **commute optimizer** compares 8 modes and ±2 h departure shifts. |
| **Indoor air hacks** | **Home air planner**: purifier sizing (CADR), budget-ranked fixes from ₹0 to ₹5,000 including a DIY Corsi-Rosenthal box filter, and daily indoor hacks (keep windows shut outside the clean window, wet-mop, lids on while cooking). |
| **Sustainable alternatives** | Metro, bus, carpool or cycling instead of driving alone; LPG or induction instead of solid fuel; inverter or solar instead of a diesel generator; composting instead of burning. |
| **Tailored to location and lifestyle** | Any city, town or village by search or GPS; every suggestion uses that place's live data and the family's own routine. |
| **Clearly explaining impact** | Every suggestion shows **weekly kg of CO₂ and µg of inhaled PM2.5 saved**, calculated from cited emission and exposure factors. A **How we calculate** dialog shows every formula and source, and the **impact tracker** adds up what you actually did. |

## Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/ask-desktop.jpg" alt="Ask EkoSafe AI answering a question about a low-emission commute, with the low-emission routine beside it" /><br/><b>Ask EkoSafe AI</b> and the personal low-emission routine</td>
<td width="50%"><img src="docs/screenshots/family-desktop.jpg" alt="Family Health Shield with a smog alert and per-member risk and steps" /><br/><b>Family Health Shield</b>: risk and steps for each person</td>
</tr>
<tr>
<td><img src="docs/screenshots/community-desktop.jpg" alt="A clean-air community with a shared alert, member counts and pledges" /><br/><b>Clean-air community</b>: shared alert, AI bulletin, pledges</td>
<td><img src="docs/screenshots/history-desktop.jpg" alt="History page with records and a trend chart" /><br/><b>History</b>: yesterday, 7 to 90-day trends and records since 1991</td>
</tr>
<tr>
<td><img src="docs/screenshots/commute-desktop.jpg" alt="Cleaner commute planner" /><br/><b>Commute optimizer</b>: PM2.5 dose and CO₂ by mode and time</td>
<td><img src="docs/screenshots/home-desktop.jpg" alt="Clean air at home planner" /><br/><b>Home air planner</b>: purifier sizing and budget fixes</td>
</tr>
</table>

**On a phone**

<p>
<img src="docs/screenshots/today-phone.jpg" width="19%" alt="Today on a phone" />
<img src="docs/screenshots/ask-phone.jpg" width="19%" alt="Ask AI on a phone" />
<img src="docs/screenshots/family-phone.jpg" width="19%" alt="Family on a phone" />
<img src="docs/screenshots/history-phone.jpg" width="19%" alt="History on a phone" />
<img src="docs/screenshots/community-phone.jpg" width="19%" alt="Community on a phone" />
</p>

<details>
<summary>Landing page</summary>

<img src="docs/screenshots/landing-desktop.jpg" width="820" alt="EkoSafe landing page" />
</details>

## Features

| Area | Feature | Details |
|---|---|---|
| 🤖 AI | **Ask EkoSafe AI** | Gemini chat grounded in today's air, the family plan, members' risk tiers (as `Member_N` codes only) and the user's lifestyle. Up to 4 actions with impact, follow-up chips, read-aloud, 5 languages. A topic-aware rule-based answer is used if the AI is unavailable. |
| 🌱 Routine | **Low-emission routine** | `engines/lifestyle.py`: today's routine, indoor hacks and sustainable switches with weekly CO₂ (kg) and PM2.5 (µg) saved. |
| 🏘️ Community | **Clean-air circles** | 8-character invite code, shared alert and plan, Gemini group bulletin, 6 collective pledges with day and week tallies. Members see counts, never each other's names or e-mails. |
| 🌫️ Air | **Live smog dashboard** | Any place on Earth (Open-Meteo + OpenStreetMap Photon search, 15 Indian quick picks, recent places, GPS). CPCB NAQI with colour, icon and text; PM2.5, PM10, NO₂, temperature, wind; winter smog-trap flag. |
| 🌤️ Weather | **Forecast** | Hourly (temperature, sky, rain chance, PM2.5) and 7-day outlook in a weather-app style sheet. |
| ⏱️ Timing | **Best outdoor window** | Cleanest 2-hour slot between 06:00 and 21:00, with a chart and an accessible table. |
| 📅 History | **History and day picker** | Yesterday's highs and lows with times, 7/30/90-day trends, period records, all-time records since 1991 (ERA5 archive), and any day in the last 90 hour by hour. |
| 👪 Family | **Family Health Shield + SOS** | Per-member risk tier, notifications, stay-safe checklist, care-plan reminder, `tel:` links for doctor, hospital, 108 and 112, doctor handoff script and red-flag symptoms. Works offline. |
| ★ Plan | **Today's plan** | One decision for the family (stay in / limit / normal), when to go out, who stays in, purifier and window actions. |
| 🏠 Home | **Indoor planner** | CADR sizing (room volume × 5 air changes/h), fixes filtered by budget, cheapest first. |
| 🚇 Travel | **Commute optimizer** | 8 modes, ±2 h shift, dose and CO₂ per trip, never recommends more CO₂, with a "How we calculate" dialog. |
| 📈 Impact | **Impact tracker + civic drafter** | Logs commutes and clean-air habits; drafts an RWA request or an open-burning complaint to the ward office. |
| 🌐 Reach | **5 languages + read aloud** | English, Hindi, Tamil, Bengali, Marathi; `<html lang>` and the speech voice follow the choice. |
| ▶️ Demo | **Simulate smog + 60-second demo** | One switch loads a fixed severe-smog scenario (NAQI 418) offline; a guided demo walks through alert, plan, SOS and commute savings. |
| 📱 Mobile | **PWA + Android** | Installable web app (manifest, maskable icons, safe-area insets) and a Capacitor Android app built by GitHub Actions. |

## Architecture

### System and deployment

```mermaid
flowchart LR
    subgraph Users
        W["Web browser<br/>ekosafe.vercel.app"]
        A["Android app<br/>Capacitor WebView"]
        P["Installed PWA"]
    end

    subgraph Vercel["Vercel (CDN)"]
        FE["React + Vite build<br/>security headers"]
        RW["Rewrite /api/* "]
    end

    subgraph Render["Render (Docker, Singapore)"]
        API["FastAPI backend<br/>engines + services"]
    end

    subgraph Data["Data and AI providers"]
        DB[("Supabase Postgres<br/>accounts, families,<br/>communities")]
        OM["Open-Meteo<br/>air, weather, archive,<br/>geocoding"]
        PH["Photon / OpenStreetMap<br/>place search"]
        GM["Google Gemini<br/>Flash-Lite + fallbacks"]
    end

    W --> FE
    A --> FE
    P --> FE
    FE --> RW --> API
    API --> DB
    API --> OM
    API --> PH
    API --> GM
    W -. "browser relay when a<br/>provider rate-limits the server" .-> OM
```

The browser only ever talks to the Vercel domain, so the session cookie stays first-party (`SameSite=Strict`) and no CORS is needed. If Open-Meteo rate-limits the shared server address, the API tells the browser exactly which provider requests to make; the browser fetches them, hands the JSON back, and the server still does every calculation (see `services/relay.py`).

### Backend modules

```mermaid
flowchart TB
    subgraph Routers["routers/ (HTTP, validation, rate limits)"]
        R1["air · history"]
        R2["shield · planner"]
        R3["assistant · routine"]
        R4["auth · family"]
        R5["community · relay · health"]
    end

    subgraph Services["services/ (orchestration)"]
        S1["AirService<br/>HistoryService"]
        S2["ShieldService<br/>PlannerService"]
        S3["AssistantService"]
        S4["AuthService<br/>FamilyService"]
        S5["CommunityService"]
        N["Narrator<br/>cache · timeout · AI budget"]
        G["grounding.py<br/>no invented numbers"]
        Z["sanitize.py<br/>strip PII and tags"]
        GS["gemini_service.py<br/>model fallback chain"]
        DBS["database.py<br/>Postgres or SQLite"]
        GU["guards.py<br/>login lockout, signup budget"]
    end

    subgraph Engines["engines/ (pure, deterministic, tested)"]
        E1["aqi · climate · window"]
        E2["risk · plan"]
        E3["indoor · exposure"]
        E4["lifestyle · weather · history"]
    end

    AJ[("data/assumptions.json<br/>every constant with its source")]

    R1 --> S1
    R2 --> S2
    R3 --> S3
    R4 --> S4
    R5 --> S5
    S2 & S3 & S5 --> N --> GS
    N --> G
    S2 & S3 --> Z
    S1 & S2 & S3 & S5 --> Engines
    S4 & S5 --> DBS
    S4 --> GU
    Engines --> AJ
```

### Data model

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "signs in with"
    USERS ||--o| HOUSEHOLDS : "keeps a family in"
    USERS ||--o{ COMMUNITY_MEMBERS : joins
    COMMUNITIES ||--o{ COMMUNITY_MEMBERS : has
    USERS ||--o{ COMMUNITY_PLEDGES : makes
    COMMUNITIES ||--o{ COMMUNITY_PLEDGES : tallies
    USERS ||--o{ COMMUNITIES : "creates"

    USERS {
        int id PK
        text name
        text email UK
        text password_hash "scrypt"
        int created_at
    }
    SESSIONS {
        text token_hash PK "SHA-256 of the cookie"
        int user_id FK
        int expires_at
    }
    HOUSEHOLDS {
        int user_id PK
        json data "members, conditions, care notes, contacts"
        int updated_at
    }
    COMMUNITIES {
        int id PK
        text name
        text code UK "8-char invite"
        text place_name
        real latitude
        real longitude
        int created_by FK
    }
    COMMUNITY_MEMBERS {
        int community_id PK
        int user_id PK
        int joined_at
    }
    COMMUNITY_PLEDGES {
        int community_id PK
        int user_id PK
        text action_id PK
        text day PK
    }
```

All six tables have row level security turned on with no policies, so Supabase's public Data API cannot read them; only the backend, connecting as the table owner, can. Lifestyle answers, the impact log and settings stay in the browser.

### AI request flow

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant API as FastAPI
    participant E as Engines (Python)
    participant N as Narrator
    participant G as Gemini

    B->>API: Question + place + lifestyle + family as Member_N codes
    API->>API: Validate (Pydantic), sanitize text, rate limit
    API->>E: Live air data from Open-Meteo
    E-->>API: NAQI, smog trap, best window, risk tiers, CO₂ and PM2.5 savings
    API->>N: Verified JSON + question in user_input tags (untrusted)
    N->>N: Cache hit? AI budget left?
    N->>G: System prompt + verified data (schema-locked JSON)
    G-->>N: Answer, actions with impact, follow-ups
    N->>N: Every number must exist in the verified data
    alt Reply fails the check
        N->>G: One repair attempt
    end
    alt Still failing, timeout or no key
        N-->>API: Rule-based answer from the engines
    else Passes
        N-->>API: Gemini answer
    end
    API-->>B: Answer + source label (AI or rules)
    B->>B: Map Member_N back to names, render as text only
```

## How the AI is kept honest

- **Grounded:** Gemini receives only verified numbers inside `<verified_data>` and must use nothing else. `services/grounding.py` rejects any reply containing a number that is not in the data (±0.5, in any script's digits, unit-tested with Devanagari).
- **Private:** names and phone numbers never leave the browser. The AI sees family members as `Member_1`, `Member_2`, and `sanitize.py` strips phone numbers, e-mails and tag characters from free text.
- **Injection-resistant:** user text sits in `<user_input>` / `<user_care_notes>` tags declared untrusted, and the characters that could close those tags are removed.
- **Schema-locked:** `response_schema` is a Pydantic model and `response_mime_type="application/json"`, so the reply is parsed, not scraped.
- **Medically safe:** no diagnosis, prescribing or dosing (also checked in code); red-flag symptoms always point to 108/112.
- **Resilient:** a model chain (`gemini-flash-lite-latest`, then `GEMINI_FALLBACK_MODELS`) skips retired or busy models; per-attempt and total timeouts; one repair attempt; a 60-calls-per-minute global budget; then a rule-based answer, so the app never goes blank.
- **Observable:** `GET /api/health` reports whether AI is on, the model chain, the last model that answered and the last error (never the key).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript 5.9 (strict), Vite 8, Tailwind CSS 3, lucide-react icons, Web Speech API, service worker |
| Mobile | Progressive Web App + Capacitor 8 Android shell, built in GitHub Actions |
| Backend | Python 3.12, FastAPI, Pydantic v2 + pydantic-settings, httpx (async), slowapi rate limits |
| AI | Google Gemini via `google-genai` (v1beta), Flash-Lite with fallbacks, schema-locked JSON |
| Data | Open-Meteo (air quality, forecast, ERA5 archive, geocoding), Photon / OpenStreetMap |
| Database | Supabase Postgres (psycopg 3 + pool), SQLite fallback for local use and tests |
| Hosting | Vercel (frontend + `/api` proxy), Render (Docker backend), Supabase (database) |
| Quality | pytest + coverage, ruff (incl. pydocstyle and complexity), mypy (strict), Vitest + Testing Library + vitest-axe with coverage gates, ESLint with jsx-a11y (strict), Prettier, pre-commit, CodeQL, GitHub Actions |

## Quality, security and accessibility

**Code quality.** Lint, format and strict type checks are clean on both sides: ruff with 30 rule sets (including pydocstyle, bandit and a cyclomatic-complexity limit of 10), mypy `--strict`, typescript-eslint strict, Prettier and TypeScript `strict`. Every public Python module, class and function has a docstring and exported TypeScript has JSDoc. The same checks run in [pre-commit](.pre-commit-config.yaml) and `make check`; see [CONTRIBUTING.md](CONTRIBUTING.md).

**Testing.** 222 backend tests at 96% coverage (engines, grounding, sanitizer, Gemini wrapper, relay, guards, every API with a mocked provider, account tests also run against real Postgres in CI) and 94 frontend tests including axe accessibility checks, both with coverage gates. CI runs dependency audits, ruff, mypy, pytest, ESLint, Prettier, TypeScript, Vitest, a production build and a Docker smoke test on every push; CodeQL scans both languages.

**Security.**
- Secrets only from environment variables (`SecretStr`); `.env` is git-ignored.
- Strict Pydantic bounds on every input; unknown fields are rejected (a stray `name` or `phone` gets a 422).
- Passwords hashed with scrypt and compared in constant time; unknown e-mails still run a dummy hash. Sessions are 256-bit tokens in an `HttpOnly`, `Secure`, `SameSite=Strict` cookie; the database stores only their SHA-256.
- Abuse limits that hold even with a spoofed IP: per-e-mail login lockout (5 failures / 15 min), sign-up budget, global AI call budget, bounded concurrent password hashing; plus per-IP rate limits.
- Same-origin checks on every write, a strict Content-Security-Policy (no inline scripts), HSTS, `X-Frame-Options: DENY`, 16 KB body cap, generic 502 on upstream errors, non-root container.
- AI text is rendered only as React text nodes; `tel:` links accept digits and `+` only.
- Supply chain: pinned frontend dependencies, `pip-audit` and `npm audit` in CI, and CodeQL. See [SECURITY.md](SECURITY.md).

**Efficiency.** Air and weather are fetched concurrently and cached for 20 minutes per ~1 km square; Gemini replies are cached for 15 minutes by prompt hash; the 30-year archive loads in the background and is cached for a day. The frontend is about 95 KB of gzipped JavaScript.

**Accessibility (WCAG 2.1 AA).** NAQI shown as colour, icon and text; skip link, landmarks, visible focus, 44 px touch targets; labelled fields and fieldsets; `aria-live` results and `role="alert"` warnings; every chart has a data table; reduced-motion support; light and dark themes with matched contrast; read-aloud for summaries and the SOS script.

## Run it yourself

### With Docker (easiest)

```bash
cp .env.example backend/.env        # optional: add GEMINI_API_KEY
docker build -t ekosafe .
docker run -p 8080:8080 --env-file backend/.env -v ekosafe-data:/app/data ekosafe
```

Open http://localhost:8080 (or http://localhost:8080/app?demo=1 for the guided demo). Without `DATABASE_URL`, accounts are kept in SQLite in the `ekosafe-data` volume. Over plain HTTP from another device, add `-e COOKIE_SECURE=false`.

### Without Docker

Requirements: Python 3.12+ and Node 22+.

```bash
# Backend
cd backend
python -m venv .venv
source .venv/bin/activate              # Windows PowerShell: .venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
cp ../.env.example .env                # optional: add GEMINI_API_KEY
uvicorn app.main:app --reload --port 8000

# Frontend (second terminal)
cd frontend
npm ci
npm run dev                            # http://localhost:5173, /api proxied to :8000
```

### Tests and checks

```bash
make check                 # everything below, in one go
cd backend  && ruff check . && ruff format --check . && mypy app tests && pytest --cov
cd frontend && npm run lint && npm run format:check && npm run typecheck && npm run test:coverage
```

### Configuration

Every variable is documented in [`.env.example`](.env.example). The important ones:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Google AI Studio key. Optional: without it, every feature uses rule-based text. |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` | Model tried first, then the fallbacks in order. |
| `DATABASE_URL` | Postgres (e.g. Supabase session pooler). Unset uses SQLite at `DATABASE_PATH`. |
| `ALLOWED_ORIGINS` | Extra origins allowed to sign in, e.g. a frontend that proxies `/api`. |
| `COOKIE_SECURE` | `true` in production; `false` only for plain-HTTP testing on a LAN. |
| `DEMO_ACCOUNT` | Create and reset the shared demo account on start (default `true`). |

## Deployment

| Part | Where | How |
|---|---|---|
| Frontend | **Vercel**, project root `frontend/` | `frontend/vercel.json` builds Vite, serves every route from `index.html`, sets security headers and proxies `/api/*` to Render. Deploys on every push to `main`. |
| Backend | **Render**, free Docker service in Singapore | `render.yaml` blueprint; set `DATABASE_URL` and `GEMINI_API_KEY` as secrets. Deploys on every push to `main`. |
| Database | **Supabase** Postgres (ap-southeast-1) | Tables are created on start; the backend connects as its own table-owner role through the session pooler. |
| Android app | **GitHub Actions** → [latest release](https://github.com/abishekss2007/Eko_Safe/releases/latest) | The *Android app* workflow builds the Capacitor APK and publishes `ekosafe.apk`. To point it at another server, run the workflow by hand with that address. See [mobile/README.md](mobile/README.md). |

Free Render instances sleep after 15 idle minutes, so the first request after a quiet spell takes about a minute.

## Project structure

```
.
├── backend/
│   ├── app/
│   │   ├── main.py              app factory, middleware, lifespan wiring
│   │   ├── config.py            typed settings from environment variables
│   │   ├── security.py          CSP and headers, body cap, rate limiter, relay middleware
│   │   ├── data/assumptions.json  every constant with its source
│   │   ├── engines/             pure calculations: aqi, climate, window, risk, plan,
│   │   │                        indoor, exposure, lifestyle, weather, history
│   │   ├── prompts/             Gemini system and task prompts
│   │   ├── routers/             HTTP endpoints
│   │   ├── schemas/             Pydantic request and response models
│   │   └── services/            orchestration, Gemini, grounding, database, auth, relay
│   └── tests/                   pytest suite
├── frontend/
│   ├── src/
│   │   ├── pages/               landing, sign-up and log-in
│   │   ├── Dashboard.tsx        app shell: shared state and the seven tabs
│   │   ├── views/               Today and Family tabs
│   │   ├── components/          navigation, header and widgets; history/, day/ and
│   │   │                        community/ hold those features
│   │   ├── hooks/ lib/          state, navigation, API client, i18n, theme, relay,
│   │   │                        places, dates and storage keys
│   │   └── __tests__/           Vitest + Testing Library + axe
│   ├── public/                  manifest, icons, service worker
│   └── vercel.json              Vercel build, headers and /api proxy
├── mobile/                      Capacitor Android shell and branding scripts
├── docs/screenshots/            images used in this README
├── .github/                     CI, CodeQL and Android build workflows
├── Dockerfile                   multi-stage build: frontend + API in one image
├── Makefile                     install, lint, format, typecheck, test, check
├── .pre-commit-config.yaml      the CI checks, run before each commit
└── render.yaml                  Render blueprint
```

### API at a glance

| Method | Path | What it does |
|---|---|---|
| GET | `/api/air` | Live NAQI, pollutants, smog trap, best window, forecast for a place |
| GET | `/api/geocode` | Place search (Open-Meteo + Photon) |
| GET | `/api/history`, `/api/history/day` | History, records and a single day hour by hour |
| POST | `/api/plan`, `/api/indoor`, `/api/commute`, `/api/civic` | Today's plan, home air, commute comparison, civic letter |
| POST | `/api/routine`, `/api/assistant` | Low-emission routine and the AI assistant |
| POST | `/api/shield`, `/api/shield/demo` | Family Health Shield (signed in) and the demo family |
| POST/GET/PUT | `/api/auth/*`, `/api/family` | Sign-up, log-in, log-out, current user, demo account, family |
| GET/POST/PUT/DELETE | `/api/communities/*` | Create, join, view, pledge, leave |
| POST | `/api/relay` | Provider data fetched by the browser when a provider refuses the server |
| GET | `/api/health` | Status, AI model chain and last AI error |

## Formulas and sources

All constants live in [`backend/app/data/assumptions.json`](backend/app/data/assumptions.json), each with its source.

- **NAQI (CPCB, 2014):** `I = Ilo + (C − Blo) × (Ihi − Ilo) / (Bhi − Blo)` per pollutant; the NAQI is the highest sub-index, using 24-hour means when at least 16 of the last 24 hours are available.
- **Winter smog trap:** temperature < 15 °C, wind < 8 km/h and PM2.5 > 90 µg/m³.
- **Risk tiers:** by NAQI band; children, seniors and anyone with a condition move one tier earlier (CPCB health statements); lung or heart conditions during a smog trap move one more.
- **Best window:** lowest mean forecast PM2.5 over 2 consecutive hours between 06:00 and 21:00.
- **Purifier sizing:** `required CADR (m³/h) = length × width × height × 5` air changes per hour.
- **Commute dose:** `PM2.5 at departure × microenvironment factor × breathing rate × hours` (US EPA Exposure Factors Handbook; Goel et al. 2015, Delhi).
- **Commute CO₂:** `km × per-passenger emission factor` (India GHG Program 2015). The recommendation never raises CO₂.

---

<div align="center">

Built by **ABISHEK** ([@abishekss2007](https://github.com/abishekss2007)) · Source: [abishekss2007/Eko_Safe](https://github.com/abishekss2007/Eko_Safe)

*EkoSafe gives general air-quality guidance, not medical advice. In an emergency call 108 or 112.*

</div>
